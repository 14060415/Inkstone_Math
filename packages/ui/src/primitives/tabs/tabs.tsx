/**
 * Tabs 包装：补齐 antd Tabs 与本仓既有标签页在键盘与可访问性上的差异。
 *
 * - 选中跟随焦点：antd 的方向键 / Home / End 只移动焦点、回车才切换；本仓原有标签页
 *   都是「方向键即切换」（WAI-ARIA 自动激活），这里保持该行为，并跳过禁用项；
 * - `aria-label` 落在真正的 `role="tablist"` 上：antd 会把它透传到外层容器，读屏读不到。
 *
 * - 可关闭标签（`type="editable-card"`）的关闭按钮按项命名：antd 只给所有关闭按钮同一个
 *   `locale.removeAriaLabel`，读屏分不清关的是哪一个；项上给 `removeAriaLabel` 即可覆盖。
 * - 标签放不下时出现的「更多」按钮没有名称（antd 不给，原先读屏读到的是 antd 图标的英文名），
 *   调用方传 `moreAriaLabel`。它的默认图标也在这里给、不经 ConfigProvider：antd 合并时上下文的
 *   moreIcon 优先于组件 prop，会盖掉调用方自己的图标。
 *
 * - 没有选中项时仍可用 Tab 键进入：antd 只给选中的标签 `tabIndex=0`，受控 `activeKey`
 *   不对应任何标签（如文件侧栏的首页视图）时整条 tablist 都不可达；这里按 roving tabindex
 *   让第一个可用标签可聚焦，不改变选中状态（`aria-selected` 仍为 false）。
 * - 位置用 antd 6 的 `tabPlacement`（`start` / `end` / `top` / `bottom`）；已弃用的
 *   `tabPosition` 不再透传，避免 antd 的弃用告警。
 *
 * 只处理本组件自己的 tablist（不响应面板内容里嵌套的 tab）。受控 / 非受控两种用法都支持。
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Tabs as AntdTabs, type TabsProps } from 'antd';
import { EllipsisIcon } from '@inkstone/icons';

export type UiTabItem = NonNullable<TabsProps['items']>[number] & {
    /** 该项关闭按钮的可访问名称（仅可关闭的标签有效）。 */
    removeAriaLabel?: string;
};

export type UiTabsProps = Omit<TabsProps, 'items' | 'tabPosition'> & {
    readonly items?: readonly UiTabItem[];
    readonly 'aria-label'?: string;
    /** 标签放不下时「更多」按钮的可访问名称。 */
    readonly moreAriaLabel?: string;
};

/** 「更多」按钮的默认图标；调用方给的 `moreIcon` / `more.icon` 优先。 */
const DEFAULT_MORE_ICON = <EllipsisIcon size={16} aria-hidden="true" />;

type TabKey = string;

/**
 * 标签节点上 `data-node-key` 的取值：antd（rc-tabs）写入时把双引号换成 `TABS_DQ`，
 * 按 key 找节点时用同一规则，否则含双引号的 key（如 JSON 形式的文件标签）对不上。
 */
function dataNodeKey(key: React.Key): string {
    return String(key).replace(/"/g, 'TABS_DQ');
}

/** 去掉本包扩展的字段，只把 antd 认识的项属性交给 antd。 */
function toAntdItem(item: UiTabItem): NonNullable<TabsProps['items']>[number] {
    const antdItem = { ...item };
    delete antdItem.removeAriaLabel;
    return antdItem;
}

export function Tabs({
    items,
    activeKey,
    defaultActiveKey,
    onChange,
    tabPlacement,
    'aria-label': ariaLabel,
    moreAriaLabel,
    moreIcon,
    more,
    ...props
}: UiTabsProps): React.JSX.Element {
    const hostRef = useRef<HTMLDivElement>(null);
    const [innerKey, setInnerKey] = useState<TabKey | undefined>(
        defaultActiveKey ?? items?.find(item => !item.disabled)?.key
    );
    const currentKey = activeKey ?? innerKey;

    const ownTabList = (): HTMLElement | null =>
        hostRef.current?.querySelector<HTMLElement>('[role="tablist"]') ?? null;

    useLayoutEffect(() => {
        const tabList = ownTabList();
        if (!tabList) return;
        if (ariaLabel) tabList.setAttribute('aria-label', ariaLabel);
        else tabList.removeAttribute('aria-label');
        syncRovingTabIndex(tabList);
        // 「更多」按钮在 tablist 里，rc-tabs 让它控制 `${id}-more-popup` 列表；额外内容里的
        // 下拉选择是 input，不会被选中。
        const moreButton = [
            ...tabList.querySelectorAll<HTMLElement>(
                'button[aria-haspopup="listbox"][aria-controls$="-more-popup"]'
            ),
        ].find(button => button.closest('[role="tablist"]') === tabList);
        if (moreButton && moreAriaLabel) {
            moreButton.setAttribute('aria-label', moreAriaLabel);
        } else moreButton?.removeAttribute('aria-label');
        const removeLabels = new Map(
            (items ?? []).flatMap(item =>
                item.removeAriaLabel
                    ? [[dataNodeKey(item.key), item.removeAriaLabel] as const]
                    : []
            )
        );
        if (removeLabels.size === 0) return;
        for (const node of tabList.querySelectorAll<HTMLElement>(
            '[data-node-key]'
        )) {
            const label = removeLabels.get(
                node.getAttribute('data-node-key') ?? ''
            );
            const removeButton = node.querySelector('button');
            if (label && removeButton) {
                removeButton.setAttribute('aria-label', label);
            }
        }
    });

    /** 选中项存在时与 antd 一致；否则让第一个可用标签成为 Tab 键入口。 */
    const syncRovingTabIndex = (tabList: HTMLElement): void => {
        const enabledKeys = (items ?? [])
            .filter(item => !item.disabled)
            .map(item => dataNodeKey(item.key));
        const focusKey =
            currentKey !== undefined &&
            enabledKeys.includes(dataNodeKey(currentKey))
                ? dataNodeKey(currentKey)
                : enabledKeys[0];
        for (const node of tabList.querySelectorAll<HTMLElement>(
            '[data-node-key]'
        )) {
            if (node.parentElement?.closest('[role="tablist"]') !== tabList) {
                continue;
            }
            const tab = node.querySelector<HTMLElement>('[role="tab"]');
            if (!tab) continue;
            tab.tabIndex =
                node.getAttribute('data-node-key') === focusKey ? 0 : -1;
        }
    };

    const select = (key: TabKey): void => {
        if (activeKey === undefined) setInnerKey(key);
        onChange?.(key);
    };

    const vertical = tabPlacement === 'start' || tabPlacement === 'end';
    const followKeyboardFocus = (event: React.KeyboardEvent): void => {
        const target = event.target;
        if (
            !(target instanceof HTMLElement) ||
            target.getAttribute('role') !== 'tab' ||
            target.closest('[role="tablist"]') !== ownTabList()
        ) {
            return;
        }
        const enabled = (items ?? []).filter(item => !item.disabled);
        if (enabled.length === 0) return;
        // 从事件起点标签推算；首页等无选中项状态不能用 currentKey 推算。
        const focusedKey = target
            .closest('[data-node-key]')
            ?.getAttribute('data-node-key');
        const index = enabled.findIndex(
            item => dataNodeKey(item.key) === focusedKey
        );
        if (index === -1) return;
        const next = vertical ? 'ArrowDown' : 'ArrowRight';
        const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
        let nextIndex: number | null = null;
        if (event.key === next) nextIndex = (index + 1) % enabled.length;
        else if (event.key === previous)
            nextIndex = (index - 1 + enabled.length) % enabled.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = enabled.length - 1;
        if (nextIndex === null || enabled[nextIndex].key === currentKey) return;
        select(enabled[nextIndex].key);
    };

    return (
        <div
            ref={hostRef}
            style={{ display: 'contents' }}
            onKeyDown={followKeyboardFocus}
        >
            <AntdTabs
                {...props}
                items={items?.map(toAntdItem)}
                more={{ icon: moreIcon ?? DEFAULT_MORE_ICON, ...more }}
                {...(tabPlacement ? { tabPlacement } : {})}
                activeKey={currentKey}
                onChange={select}
            />
        </div>
    );
}
