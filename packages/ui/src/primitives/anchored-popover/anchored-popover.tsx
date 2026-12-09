/**
 * 锚定浮层：对齐到一段文本选区（`Range`）或任意元素，基于 Base UI Popover 的虚拟锚点。
 * antd Popover 只能挂在真实子元素上，按选区定位时要另摆一个假锚点元素并在滚动时自己重算。
 *
 * - 每次重新定位都读取锚点的当前矩形；滚动、窗口与浮层尺寸变化时由 Base UI 自动跟随。
 *   传入另一个锚点对象即重新对齐（例如原文重排后重新算出的 Range）。
 * - 只负责定位与外观：渲染即显示，不响应点外、Esc 等关闭方式（Base UI 的关闭请求被忽略），
 *   何时收起由调用方决定。
 * - 打开时不移动焦点、收起时不还焦点：浮层跟着选区出现，焦点应留在原处；
 *   需要焦点的内容自己 autoFocus。
 * - 弹层不预设角色（Base UI 默认是 dialog），语义由内容或调用方经 `role`、`aria-*` 给出。
 * - 外观与 `Popover` 一致：细边框、阴影、`--popover` 底色；层级取 `--layer-popup-base`。
 */
import React, { useMemo, type HTMLAttributes, type ReactNode } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import clsx from 'clsx';
import styles from './anchored-popover.module.css';

type PositionerProps = BasePopover.Positioner.Props;

const appearances = {
    standard: undefined,
    content: styles.flush,
    bare: styles.bare,
} as const;

export interface AnchoredPopoverProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'children'
> {
    /** 对齐目标：文本选区或元素。 */
    readonly anchor: Range | Element;
    /** 优先放在锚点的哪一侧；放不下时翻到对侧。 */
    readonly side?: PositionerProps['side'];
    /** 与锚点的间距（px）。 */
    readonly sideOffset?: number;
    readonly align?: PositionerProps['align'];
    /** standard 带内边距；content 内容自带版式、去掉内边距；bare 连外框也去掉。 */
    readonly appearance?: keyof typeof appearances;
    readonly children: ReactNode;
}

function isRange(anchor: Range | Element): anchor is Range {
    return 'commonAncestorContainer' in anchor;
}

/** 选区没有对应元素：给定位一个读取选区矩形的虚拟元素，并以所在元素监听滚动祖先。 */
function toPositionAnchor(
    anchor: Range | Element
): NonNullable<PositionerProps['anchor']> {
    if (!isRange(anchor)) return anchor;
    const container = anchor.commonAncestorContainer;
    return {
        getBoundingClientRect: () => anchor.getBoundingClientRect(),
        getClientRects: () => anchor.getClientRects(),
        contextElement:
            container.nodeType === Node.ELEMENT_NODE
                ? (container as Element)
                : (container.parentElement ?? undefined),
    };
}

export function AnchoredPopover({
    anchor,
    side = 'top',
    sideOffset = 0,
    align,
    appearance = 'standard',
    className,
    role,
    children,
    ...props
}: AnchoredPopoverProps): React.JSX.Element {
    const positionAnchor = useMemo(() => toPositionAnchor(anchor), [anchor]);
    return (
        // 受控常开且不接 onOpenChange：Base UI 的点外 / Esc 关闭请求不改变显示。
        <BasePopover.Root open>
            <BasePopover.Portal>
                <BasePopover.Positioner
                    className={styles.positioner}
                    anchor={positionAnchor}
                    side={side}
                    sideOffset={sideOffset}
                    align={align}
                >
                    <BasePopover.Popup
                        {...props}
                        // 显式传入（含 undefined）才能覆盖 Base UI 默认的 dialog 角色。
                        role={role}
                        initialFocus={false}
                        finalFocus={false}
                        className={clsx(
                            styles.popup,
                            appearances[appearance],
                            className
                        )}
                    >
                        {children}
                    </BasePopover.Popup>
                </BasePopover.Positioner>
            </BasePopover.Portal>
        </BasePopover.Root>
    );
}
