import React, {
    type HTMLAttributes,
    type PropsWithChildren,
    type ReactNode,
} from 'react';
import clsx from 'clsx';
import { CircleXIcon } from '@inkstone/icons';
import { Empty } from '../../primitives/empty/empty';
import { HeadingContent } from '../heading-content/heading-content';
import styles from './state-panel.module.css';

export interface StatePanelProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'role' | 'className' | 'title'
> {
    readonly variant: 'loading' | 'empty' | 'error';
    /** error：强调错误的描边、文字与圆底图标；默认保留中性外观。 */
    readonly tone?: 'neutral' | 'error';
    /** 标题前的图标或 Spin。 */
    readonly icon?: ReactNode;
    /** 标题；`titleAs` 决定它在文档大纲里的层级。 */
    readonly title?: ReactNode;
    readonly titleAs?: 'h1' | 'h2' | 'h3' | 'strong';
    /** 标题下的说明。 */
    readonly description?: ReactNode;
    /** 说明之后的操作（重试等）。 */
    readonly actions?: ReactNode;
    /** md：页面 / 区块级占位；sm：紧凑的行内或遮罩提示（小号标题与说明）。 */
    readonly size?: 'md' | 'sm';
    /** 较矮的占位（区块内），默认是整块内容区高度。 */
    readonly compact?: boolean;
    /** 去掉虚线外框与底色，只保留居中排版：用于包裹 Spin / Empty 这类自带外观的内容。 */
    readonly bare?: boolean;
    /** 撑满 flex 父容器剩余空间，取代固定的最小高度。 */
    readonly fill?: boolean;
    /** 半透明地盖住最近的定位祖先（刷新中的遮罩），隐含 `bare` 与 `size="sm"`。 */
    readonly overlay?: boolean;
    readonly className?: string;
}

/**
 * 加载 / 空 / 错误三种占位的统一外壳：居中排版、状态语义（status / alert、aria-busy）
 * 与标题说明的排版都在这里，业务侧只传内容，不再各自手写居中容器与文字层级。
 */
export function StatePanel({
    variant,
    tone,
    icon,
    title,
    titleAs: Title = 'h2',
    description,
    actions,
    size,
    compact,
    bare,
    fill,
    overlay,
    className,
    children,
    ...rest
}: PropsWithChildren<StatePanelProps>): React.JSX.Element {
    const small = size === 'sm' || (overlay && size === undefined);
    const stateIcon =
        icon === undefined && variant === 'error' ? (
            <CircleXIcon size={24} aria-hidden="true" />
        ) : (
            icon
        );
    const iconContent = stateIcon ? (
        <span className={styles.icon}>{stateIcon}</span>
    ) : (
        stateIcon
    );
    const content = (
        <HeadingContent
            title={
                title ? <Title className={styles.title}>{title}</Title> : null
            }
            description={description}
            descriptionClassName={styles.description}
        >
            {children}
        </HeadingContent>
    );
    const actionContent = actions ? (
        <div className={styles.actions}>{actions}</div>
    ) : null;

    return (
        <div
            {...rest}
            className={clsx(
                styles.root,
                compact && styles.compact,
                (bare || overlay) && styles.bare,
                fill && styles.fill,
                overlay && styles.overlay,
                small && styles.small,
                tone === 'error' && styles.errorTone,
                className
            )}
            role={variant === 'error' ? 'alert' : 'status'}
            aria-busy={variant === 'loading' || undefined}
        >
            {variant === 'empty' ? (
                <Empty
                    image={iconContent}
                    styles={{
                        root: { margin: 0 },
                        image: { height: 'auto', marginBottom: small ? 8 : 12 },
                        footer: { marginTop: small ? 8 : 12 },
                    }}
                    description={
                        <div className={styles.content}>{content}</div>
                    }
                >
                    {actionContent}
                </Empty>
            ) : (
                <>
                    {iconContent}
                    {content}
                    {actionContent}
                </>
            )}
        </div>
    );
}
