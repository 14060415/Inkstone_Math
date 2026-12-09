import React, { forwardRef } from 'react';
import { Tag as AntdTag, type TagProps as AntdTagProps } from 'antd';
import clsx from 'clsx';
import { XIcon } from '@inkstone/icons';
import type { Tone } from '../../composite/tones/tones';
import styles from './tag.module.css';
export interface TagProps extends Omit<AntdTagProps, 'color'> {
    readonly tone?: Tone;
    readonly variant?: 'filled' | 'outlined';
    readonly size?: 'sm' | 'md';
}
/**
 * 可关闭标签的关闭图标换成 @inkstone/icons。不经 ConfigProvider 配：antd 拿到全局 closeIcon
 * 就会给所有标签都加上关闭按钮。图标本身就是关闭按钮——antd 把 role、tabIndex 与「关闭」
 * 名称加在它上面，所以这里不能标 aria-hidden。
 */
const CLOSE_ICON = <XIcon size={12} />;

const StaticTag = forwardRef<HTMLSpanElement, TagProps>(function Tag(
    {
        tone = 'neutral',
        size = 'md',
        variant = 'filled',
        className,
        closable,
        closeIcon,
        ...props
    },
    ref
) {
    return (
        <AntdTag
            {...props}
            ref={ref}
            closable={closable}
            closeIcon={closeIcon ?? (closable ? CLOSE_ICON : undefined)}
            className={clsx(styles.root, className)}
            variant={variant}
            data-tone={tone}
            data-size={size}
            data-variant={variant}
        />
    );
});

export type CheckableTagProps = React.ComponentProps<
    typeof AntdTag.CheckableTag
>;
function CheckableTag({
    className,
    ...props
}: CheckableTagProps): React.JSX.Element {
    return (
        <AntdTag.CheckableTag
            {...props}
            className={clsx(styles.checkable, className)}
        />
    );
}
export const Tag = Object.assign(StaticTag, { CheckableTag });
