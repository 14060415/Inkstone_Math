import React, { type ReactNode } from 'react';
import clsx from 'clsx';
import styles from './list-item.module.css';

export interface ListItemProps {
    /** 行首图标，通常是一个 `<IconTile>`。 */
    readonly icon?: ReactNode;
    /** 单行标题，超长省略；需要标题语义时传入 `<h3>` 等元素，排版照旧由这里负责。 */
    readonly title: ReactNode;
    /** 图标相对文字块的纵向位置：center 居中（默认）；start 与首行顶部对齐，说明行数不一时图标位置稳定。 */
    readonly iconAlign?: 'center' | 'start';
    /** 标题下的弱说明，最多两行。 */
    readonly description?: ReactNode;
    /** 行尾的操作或控件；窄宽度下换到下一行并靠右。 */
    readonly extra?: ReactNode;
    /** card：带细边框的面板；plain：只有上下留白，用于紧凑列表。 */
    readonly variant?: 'card' | 'plain';
    readonly className?: string;
    /** 行下方的展开内容（表单等）。 */
    readonly children?: ReactNode;
}

/**
 * 「图标 + 标题 + 说明（+ 行尾操作）」的列表行。只负责排版，不带语义角色：
 * listitem / article 等由调用方在外层表达。
 */
export function ListItem({
    icon,
    iconAlign = 'center',
    title,
    description,
    extra,
    variant = 'plain',
    className,
    children,
}: ListItemProps): React.JSX.Element {
    return (
        <div className={clsx(styles.root, styles[variant], className)}>
            <div className={styles.row}>
                <div className={styles.main} data-icon-align={iconAlign}>
                    {icon}
                    <div className={styles.text}>
                        <div className={styles.title}>{title}</div>
                        {description ? (
                            <div className={styles.description}>
                                {description}
                            </div>
                        ) : null}
                    </div>
                </div>
                {extra ? <div className={styles.extra}>{extra}</div> : null}
            </div>
            {children ? <div className={styles.body}>{children}</div> : null}
        </div>
    );
}
