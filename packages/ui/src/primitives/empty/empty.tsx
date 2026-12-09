import React from 'react';
import { Empty as AntdEmpty, type EmptyProps as AntdEmptyProps } from 'antd';
import { InboxIcon } from '@inkstone/icons';
import styles from './empty.module.css';

export type EmptyProps = AntdEmptyProps;

/** 兜底图形与其他空态图标同档（24）；image 槽的固定高度由 FALLBACK_STYLES 清掉。 */
const FALLBACK_IMAGE = (
    <span className={styles.image}>
        <InboxIcon size={24} aria-hidden="true" />
    </span>
);
const FALLBACK_STYLES = { image: { height: 'auto' } };

function EmptyComponent({
    image,
    styles: semanticStyles,
    ...props
}: EmptyProps): React.JSX.Element {
    const isFallback = image === undefined;
    return (
        <AntdEmpty
            {...props}
            image={isFallback ? FALLBACK_IMAGE : image}
            styles={
                isFallback && semanticStyles === undefined
                    ? FALLBACK_STYLES
                    : semanticStyles
            }
        />
    );
}

/**
 * antd Empty 出口：不给 image 时用 lucide Inbox 兜底，不再显示组件库自带的收纳盒插画。
 * 调用方自带 styles 时整份沿用，由调用方决定 image 槽高度。
 * `PRESENTED_IMAGE_SIMPLE` 等 antd 图形仍可显式传入。
 */
export const Empty = Object.assign(EmptyComponent, {
    PRESENTED_IMAGE_DEFAULT: AntdEmpty.PRESENTED_IMAGE_DEFAULT,
    PRESENTED_IMAGE_SIMPLE: AntdEmpty.PRESENTED_IMAGE_SIMPLE,
});
