import React, { type ReactNode } from 'react';
import clsx from 'clsx';
import styles from './panel-header.module.css';

export interface PanelHeaderProps {
    readonly title: ReactNode;
    /** 标题在文档大纲里的层级；视觉只由 `size` 决定。 */
    readonly titleAs?: 'h1' | 'h2' | 'h3';
    /** 供外层 aria-labelledby 引用。 */
    readonly titleId?: string;
    /**
     * 透传给标题元素的少量属性：导航后把焦点交给标题时用 `tabIndex: -1`，供宿主定位用 `data-*`。
     * 不接受 className / style，标题排版只由 `size` 决定。
     */
    readonly titleProps?: { readonly tabIndex?: number } & {
        readonly [key: `data-${string}`]: string;
    };
    /** 标题前的图标，通常是 `<IconTile>`。 */
    readonly icon?: ReactNode;
    /** 与标题同一行、紧随其后的弱信息（版本号、计数、副标题）。 */
    readonly meta?: ReactNode;
    /** 标题下方的说明，单行省略。 */
    readonly subtitle?: ReactNode;
    /** 行尾的操作按钮组。 */
    readonly actions?: ReactNode;
    /** 底部分隔线。 */
    readonly divider?: boolean;
    /** sm：子页 / 二级标题；md：面板 / 弹窗标题；lg：详情页大标题。 */
    readonly size?: 'sm' | 'md' | 'lg';
    readonly className?: string;
}

/**
 * 面板、弹窗、抽屉与卡片的页头：「图标 + 标题（+ 同行弱信息）+ 说明 + 行尾操作」。
 * 只负责排版，不带内边距（由所在容器决定）；根节点是普通 div，
 * 不用 `<header>`，避免在弹窗内部产生多余的 banner 地标。
 */
export function PanelHeader({
    title,
    titleAs: Title = 'h2',
    titleId,
    titleProps,
    icon,
    meta,
    subtitle,
    actions,
    divider = false,
    size = 'md',
    className,
}: PanelHeaderProps): React.JSX.Element {
    return (
        <div
            className={clsx(
                styles.root,
                styles[size],
                divider && styles.divider,
                className
            )}
        >
            {icon}
            <div className={styles.text}>
                <div className={styles.titleRow}>
                    <Title
                        {...titleProps}
                        id={titleId}
                        className={styles.title}
                    >
                        {title}
                    </Title>
                    {meta ? <span className={styles.meta}>{meta}</span> : null}
                </div>
                {subtitle ? (
                    <div className={styles.subtitle}>{subtitle}</div>
                ) : null}
            </div>
            {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
    );
}
