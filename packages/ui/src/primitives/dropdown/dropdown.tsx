/**
 * Dropdown 包装：收口端砚下拉菜单的共同约定，避免每处调用各写一套。
 *
 * - `trigger` 默认点击打开；菜单一律不做悬停即开（悬停把鼠标的无意掠过当成意图，
 *   且指针移向菜单时菜单反而收起）；右键菜单这类特殊触发由调用方显式传入；
 * - `destroyOnHidden`：关闭即卸载，菜单项里的查询与订阅不在隐藏后继续存活；
 * - 弹层宽度随菜单内容变化，不预设最小或固定宽度；调用方需要约束时用
 *   `styles.root` 传 `minWidth` / `maxWidth`（长文案菜单建议给 `maxWidth` 上限，
 *   避免中文描述按 max-content 撑到接近视口宽）；
 * - 菜单图标统一 16px 且不参与 flex 收缩：用 antd 语义样式 `styles.itemIcon`
 *   约束尺寸。图标线宽等默认值由 app 层 `UIProviders` 的 IconProvider 统一提供，
 *   这里不再包任何 Provider——弹层根节点必须是 menu 本身，rc-dropdown 靠它的 ref
 *   做键盘焦点管理（Tab / 方向键进入菜单）。
 *
 * - Esc 关闭后焦点回到触发器（菜单按钮模式），见下方 `useReturnFocusOnEscape`。
 * - 仅在显式声明的 data-popup-boundary 内跟随滚动并由边界裁剪，其余区域沿用原有挂载配置。
 *
 * - 菜单带 1px 细边框，与 Tooltip、Popover 同一套浮层外观（见 dropdown.module.css）。
 *
 * - 显隐不做动画：`transitionName` 置空，rc-motion 没有 motionName 时直接挂载 / 隐藏弹层。
 *
 * - `autoFocus` 打开时焦点与高亮落在当前选中项（`menu.selectedKeys` 首项，或
 *   `aria-checked` 为 true 的项），不落在第一项，见下方 `FocusCurrentItem`。
 *
 * 自绘弹层（`popupRender` 返回非 menu 内容）用 `PopupSurface` 作外框，外观与菜单一致，
 * 且根元素能接收 ref。
 */
import React, {
    cloneElement,
    isValidElement,
    useCallback,
    useContext,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
    type Ref,
} from 'react';
import {
    ConfigProvider,
    Dropdown as AntdDropdown,
    type DropdownProps,
    type MenuRef,
} from 'antd';
import clsx from 'clsx';
import { CheckIcon } from '@inkstone/icons';
import classes from './dropdown.module.css';

export const MENU_ICON_SIZE = 16;

export type UiDropdownProps = Omit<
    DropdownProps,
    | 'dropdownRender'
    | 'destroyPopupOnHide'
    | 'overlayStyle'
    | 'overlayClassName'
    | 'transitionName'
    | 'popupRender'
> & {
    /** 单选菜单统一选中底色与右侧对勾，当前项取 selectedKeys 或 aria-checked。 */
    readonly singleSelection?: boolean;
    /** 固定页脚菜单，与主菜单共用菜单项和分隔线样式，由 popupRender 放到滚动区外。 */
    readonly footerMenu?: DropdownProps['menu'];
    readonly popupRender?: (
        menu: React.ReactNode,
        footer: React.ReactNode
    ) => React.ReactNode;
};

/**
 * Esc 关闭菜单后把焦点还给触发器。
 *
 * rc-dropdown 原本在 window 的 keydown 里「先聚焦触发器再关闭」，但 rc-portal 的 Esc 监听
 * 注册得更早：它先关闭弹层，rc-trigger 用 flushSync 同步提交并清理 effect，排在后面的
 * rc-dropdown 监听随之被移除、不再执行，焦点留在随弹层隐藏的菜单项上，最后落到 <body>。
 * 这里在捕获阶段记下「这次按的是 Esc」，等本菜单确实因此关闭（`onOpenChange(false)` 在同一次
 * 派发里同步到达）时再聚焦触发器；嵌套弹层只关最上层、输入法组合中的 Esc 不关弹层，都不会
 * 误移焦点。
 */
function useReturnFocusOnEscape(open: boolean): {
    readonly triggerRef: React.RefObject<HTMLElement | null>;
    readonly onClose: () => void;
} {
    const triggerRef = useRef<HTMLElement>(null);
    const escapePressedRef = useRef(false);
    useEffect(() => {
        if (!open) return undefined;
        let reset: number | undefined;
        const onKeyDown = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape' || event.isComposing) return;
            escapePressedRef.current = true;
            // 关闭在本次派发里同步发生；派发结束后复位，免得之后别的原因关闭时误还焦点。
            window.clearTimeout(reset);
            reset = window.setTimeout(() => {
                escapePressedRef.current = false;
            });
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => {
            window.removeEventListener('keydown', onKeyDown, true);
            window.clearTimeout(reset);
            escapePressedRef.current = false;
        };
    }, [open]);
    return {
        triggerRef,
        onClose: () => {
            if (!escapePressedRef.current) return;
            escapePressedRef.current = false;
            focusTriggerNode(triggerRef.current);
        },
    };
}

/**
 * 触发器可能被 Tooltip 等组件包住：此时 antd 的 ref 是 rc-trigger 的句柄
 * （含 `nativeElement`），不是 DOM 节点本身；两种形态都要能把焦点还回去。
 */
function focusTriggerNode(target: unknown): void {
    if (target instanceof HTMLElement) {
        target.focus();
        return;
    }
    if (target && typeof target === 'object' && 'nativeElement' in target) {
        const element: unknown = target.nativeElement;
        if (element instanceof HTMLElement) element.focus();
    }
}

type MenuItems = NonNullable<NonNullable<DropdownProps['menu']>['items']>;

/**
 * antd 只给 danger 菜单项设了 `:active` 的浅红底，悬停沿用通用灰底；给 danger 项补一个类，
 * 悬停 / 键盘聚焦时同样落在浅红底（见 dropdown.module.css）。
 * 单选模式同时为当前叶子项统一选中样式和右侧对勾。
 */
function decorateItems(
    items: MenuItems,
    singleSelection: boolean,
    currentKey: string | undefined
): MenuItems {
    return items.map(item => {
        if (!item) return item;
        let next = item;
        if (next.type !== 'divider' && next.type !== 'group') {
            next = { ...next, className: clsx(classes.item, next.className) };
        }
        if ('children' in next && next.children) {
            next = {
                ...next,
                children: decorateItems(
                    next.children,
                    singleSelection,
                    currentKey
                ),
            };
        }
        if ('danger' in next && next.danger) {
            next = { ...next, className: clsx(classes.danger, next.className) };
        }
        if (
            singleSelection &&
            !('children' in next) &&
            next.type !== 'divider' &&
            next.type !== 'group'
        ) {
            const selected =
                currentKey !== undefined &&
                next.key !== undefined &&
                String(next.key) === currentKey;
            next = {
                ...next,
                className: clsx(
                    selected && classes.selectedChoice,
                    next.className
                ),
                label: (
                    <span className={classes.choiceContent}>
                        <span className={classes.choiceLabel}>
                            {next.label}
                        </span>
                        <span
                            className={classes.choiceIndicator}
                            aria-hidden="true"
                        >
                            {selected ? (
                                <CheckIcon size={MENU_ICON_SIZE} />
                            ) : null}
                        </span>
                    </span>
                ),
            };
        }
        return next;
    });
}

/** 菜单里的当前项：`selectedKeys` 首项，没有时取 `aria-checked` 为 true 的项（单选菜单）。 */
function findCurrentKey(
    menu: NonNullable<DropdownProps['menu']>
): string | undefined {
    const selected = menu.selectedKeys?.[0];
    if (selected !== undefined) return selected;
    const find = (items: MenuItems): string | undefined => {
        for (const item of items) {
            if (!item) continue;
            if ('children' in item && item.children) {
                const key = find(item.children);
                if (key !== undefined) return key;
            }
            if (
                item.key !== undefined &&
                'aria-checked' in item &&
                item['aria-checked'] === true
            ) {
                return String(item.key);
            }
        }
        return undefined;
    };
    return menu.items && find(menu.items);
}

/**
 * rc-dropdown 打开时对弹层根节点调 `focus()`；rc-menu 没有 active 项时把焦点给第一项，
 * 菜单项获得焦点即成为 active（带背景高亮），于是高亮总在第一项。rc-menu 只有受控的
 * `activeKey`，受控后方向键移不动，所以这里接住 `focus()`，改为聚焦当前项——它随之成为
 * active，之后方向键照常从这里移动。找不到当前项时退回菜单自己的 `focus()`。
 */
function FocusCurrentItem({
    menu,
    currentKey,
    ref,
}: {
    readonly menu: React.ReactNode;
    readonly currentKey: string;
    readonly ref?: Ref<Pick<MenuRef, 'focus'>>;
}): React.ReactNode {
    const menuRef = useRef<MenuRef>(null);
    useImperativeHandle(
        ref,
        () => ({
            focus: options => {
                const item = menuRef.current?.menu?.findItem({
                    key: currentKey,
                });
                if (item) item.focus(options);
                else menuRef.current?.focus(options);
            },
        }),
        [currentKey]
    );
    return isValidElement<{ ref?: Ref<MenuRef> }>(menu)
        ? cloneElement(menu, { ref: menuRef })
        : menu;
}

export function Dropdown({
    trigger = ['click'],
    destroyOnHidden = true,
    styles: semanticStyles,
    menu,
    singleSelection = false,
    open,
    onOpenChange,
    popupRender,
    footerMenu,
    getPopupContainer,
    ...props
}: UiDropdownProps): React.JSX.Element {
    const { getPopupContainer: configuredPopupContainer } = useContext(
        ConfigProvider.ConfigContext
    );
    const getBoundaryPopupContainer = useCallback(
        (trigger: HTMLElement): HTMLElement =>
            trigger.closest<HTMLElement>('[data-popup-boundary]') ??
            configuredPopupContainer?.(trigger) ??
            trigger.ownerDocument.body,
        [configuredPopupContainer]
    );
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const { triggerRef, onClose } = useReturnFocusOnEscape(
        open ?? uncontrolledOpen
    );
    const currentKey = menu && findCurrentKey(menu);
    return (
        <AntdDropdown
            // antd 把 ref 与子元素的 ref 合并，指向触发器本身。
            ref={triggerRef}
            open={open}
            getPopupContainer={getPopupContainer ?? getBoundaryPopupContainer}
            onOpenChange={(nextOpen, info) => {
                setUncontrolledOpen(nextOpen);
                if (!nextOpen) onClose();
                onOpenChange?.(nextOpen, info);
            }}
            trigger={trigger}
            transitionName=""
            destroyOnHidden={destroyOnHidden}
            popupRender={
                popupRender || currentKey !== undefined
                    ? menuNode => {
                          const node =
                              currentKey === undefined ? (
                                  menuNode
                              ) : (
                                  <FocusCurrentItem
                                      menu={menuNode}
                                      currentKey={currentKey}
                                  />
                              );
                          const footer =
                              footerMenu &&
                              isValidElement<
                                  NonNullable<DropdownProps['menu']>
                              >(menuNode)
                                  ? cloneElement(menuNode, {
                                        ...footerMenu,
                                        role: 'menu',
                                        id: undefined,
                                        'aria-label': undefined,
                                        selectable: false,
                                        selectedKeys: [],
                                        items:
                                            footerMenu.items &&
                                            decorateItems(
                                                footerMenu.items,
                                                false,
                                                undefined
                                            ),
                                    })
                                  : null;
                          return popupRender ? popupRender(node, footer) : node;
                      }
                    : undefined
            }
            menu={
                menu && {
                    ...menu,
                    // 子菜单仅在显式边界内裁剪；外部沿用 Menu 原有的上下文配置。
                    getPopupContainer:
                        menu.getPopupContainer ?? getBoundaryPopupContainer,
                    items:
                        menu.items &&
                        decorateItems(menu.items, singleSelection, currentKey),
                    className: clsx(classes.menu, menu.className),
                }
            }
            styles={
                typeof semanticStyles === 'function'
                    ? semanticStyles
                    : {
                          ...semanticStyles,
                          itemIcon: {
                              flexShrink: 0,
                              width: MENU_ICON_SIZE,
                              height: MENU_ICON_SIZE,
                              ...semanticStyles?.itemIcon,
                          },
                      }
            }
            {...props}
        />
    );
}
