import React, { forwardRef, type HTMLAttributes } from 'react';
import clsx from 'clsx';
import styles from './popup-surface.module.css';

interface PopupSurfaceProps extends HTMLAttributes<HTMLDivElement> {
    /** 自绘 Dropdown 交互面板：接收首次 Tab，之后保留原生控件遍历。 */
    readonly nativeTabNavigation?: boolean;
}

/**
 * 自绘下拉弹层（Dropdown `popupRender` 返回非 menu 内容时）的外观：圆角、细边框、内边距、底色
 * 与阴影取共享 token，与菜单弹层、提示气泡保持一致。根节点可接收 ref，
 * 满足 rc-dropdown 的焦点管理要求。
 */
export const PopupSurface = forwardRef<HTMLDivElement, PopupSurfaceProps>(
    function PopupSurface(
        { className, nativeTabNavigation, tabIndex, onKeyDown, ...props },
        ref
    ) {
        return (
            <div
                {...props}
                ref={ref}
                className={clsx(styles.root, className)}
                tabIndex={tabIndex ?? (nativeTabNavigation ? -1 : undefined)}
                onKeyDown={event => {
                    // rc-dropdown 默认把面板内的 Tab 视为离开菜单；Escape 仍交给它处理。
                    if (nativeTabNavigation && event.key === 'Tab') {
                        event.stopPropagation();
                    }
                    onKeyDown?.(event);
                }}
            />
        );
    }
);
