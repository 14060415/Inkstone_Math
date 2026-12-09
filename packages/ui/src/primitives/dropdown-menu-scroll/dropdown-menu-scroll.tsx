/**
 * Dropdown 菜单的悬浮滚动区：在 `popupRender` 里包住 antd 生成的菜单节点，菜单超过
 * `className` 给的最大高度后在弹层内滚动，滚动条不占菜单宽度。
 *
 * rc-dropdown 对弹层根节点的 ref 调 `focus()`，把键盘焦点送进菜单（方向键 / Tab）；包了
 * 滚动区后根节点不再是菜单，这里接住那个 ref，把 `focus()` 转给菜单本身。弹层外观（圆角、
 * 底色、阴影）由滚动区外框承担，菜单自己的阴影会被视口裁掉。
 */
import React, {
    cloneElement,
    isValidElement,
    useImperativeHandle,
    useRef,
    type ReactNode,
    type Ref,
} from 'react';
import type { MenuRef } from 'antd';
import clsx from 'clsx';
import {
    ScrollArea,
    type ScrollAreaThumb,
} from '../../composite/scroll-area/scroll-area';
import styles from './dropdown-menu-scroll.module.css';

export interface DropdownMenuScrollProps {
    /** `popupRender` 收到的菜单节点。 */
    readonly menu: ReactNode;
    readonly header?: ReactNode;
    readonly footer?: ReactNode;
    /** 外框类名：用 max-height 限定菜单的可见高度。 */
    readonly className?: string;
    readonly thumb?: ScrollAreaThumb;
    readonly fade?: boolean;
    /** rc-dropdown 经 antd 传下来的弹层 ref，只用到 `focus()`。 */
    readonly ref?: Ref<Pick<MenuRef, 'focus'>>;
}

export function DropdownMenuScroll({
    menu,
    header,
    footer,
    className,
    thumb,
    fade,
    ref,
}: DropdownMenuScrollProps): React.JSX.Element {
    const menuRef = useRef<MenuRef>(null);
    useImperativeHandle(
        ref,
        () => ({ focus: options => menuRef.current?.focus(options) }),
        []
    );
    const scroll = (
        <ScrollArea
            className={clsx(
                header || footer ? styles.scroll : styles.root,
                !header && !footer && className
            )}
            classNames={{ content: styles.content }}
            orientation="vertical"
            thumb={thumb}
            fade={fade}
            // 焦点留在菜单上：视口不进 Tab 顺序，方向键由菜单处理。
            tabIndex={-1}
        >
            {isValidElement<{ ref?: Ref<MenuRef> }>(menu)
                ? cloneElement(menu, { ref: menuRef })
                : menu}
        </ScrollArea>
    );
    if (!header && !footer) return scroll;
    return (
        <div className={clsx(styles.root, styles.panel, className)}>
            {Boolean(header) && <div className={styles.header}>{header}</div>}
            {scroll}
            {Boolean(footer) && <div className={styles.footer}>{footer}</div>}
        </div>
    );
}
