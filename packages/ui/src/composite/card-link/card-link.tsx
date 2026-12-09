/**
 * 卡片 / 列表行的「打开」入口：放在标题上的链接，而不是把整块容器做成按钮。
 *
 * - 容器保持普通元素（article / li / div），只有这个链接可聚焦，读屏读作「链接，<标题>」；
 * - 应用内动作（打开预览等）没有可跳转的 URL，而 HashRouter 下 `href="#"` 会改写路由，
 *   所以不写 href，改由 `role="link"`、`tabIndex` 与回车键补齐链接语义（链接只响应回车）；
 * - `stretched` 时链接的 ::after 铺满最近的定位祖先（容器需 `position: relative`），
 *   鼠标点在卡片任意位置都落到这个链接上；卡片里的其他控件需自行提升层级。
 */
import React, { forwardRef, type KeyboardEvent, type MouseEvent } from 'react';
import clsx from 'clsx';
import styles from './card-link.module.css';

export interface CardLinkProps extends Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    'href' | 'onClick' | 'role' | 'tabIndex'
> {
    readonly onOpen: () => void;
    /** 让点击区域覆盖整张卡片。 */
    readonly stretched?: boolean;
    readonly disabled?: boolean;
}

export const CardLink = forwardRef<HTMLAnchorElement, CardLinkProps>(
    function CardLink(
        {
            onOpen,
            stretched = false,
            disabled = false,
            className,
            onKeyDown,
            ...props
        },
        ref
    ) {
        const open = (event: MouseEvent | KeyboardEvent): void => {
            event.preventDefault();
            if (!disabled) onOpen();
        };
        return (
            <a
                ref={ref}
                role="link"
                tabIndex={disabled ? -1 : 0}
                aria-disabled={disabled || undefined}
                className={clsx(
                    styles.root,
                    stretched && styles.stretched,
                    className
                )}
                onClick={open}
                onKeyDown={event => {
                    onKeyDown?.(event);
                    if (!event.defaultPrevented && event.key === 'Enter') {
                        open(event);
                    }
                }}
                {...props}
            />
        );
    }
);

export interface CardButtonProps extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'type'
> {
    /** 让点击区域覆盖整张卡片。 */
    readonly stretched?: boolean;
}

/**
 * 卡片上的「动作」入口（例如展开一个浮层），与 CardLink 同一外观：原生按钮，
 * 回车 / 空格由浏览器处理；转发 ref 与其余属性，可以直接作为浮层的触发元素。
 */
export const CardButton = forwardRef<HTMLButtonElement, CardButtonProps>(
    function CardButton({ stretched = false, className, ...props }, ref) {
        return (
            <button
                ref={ref}
                type="button"
                className={clsx(
                    styles.root,
                    styles.button,
                    stretched && styles.stretched,
                    className
                )}
                {...props}
            />
        );
    }
);
