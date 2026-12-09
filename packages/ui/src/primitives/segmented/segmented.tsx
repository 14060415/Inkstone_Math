import React from 'react';
import {
    Segmented as AntdSegmented,
    type SegmentedProps as AntdSegmentedProps,
} from 'antd';
import clsx from 'clsx';
import styles from './segmented.module.css';

const sizes = { sm: 'small', md: 'middle', lg: 'large' } as const;

export type SegmentedProps<Value = string | number> = Omit<
    AntdSegmentedProps<Value>,
    'size'
> & {
    readonly size?: keyof typeof sizes;
    readonly ref?: React.Ref<HTMLDivElement>;
};
export type SegmentedOption<Value = string | number> =
    SegmentedProps<Value>['options'][number];

/** 颜色与尺寸由 segmented.theme.ts 映射到 antd 组件 token；这里只补 antd 不重置的字重与字号档。 */
export function Segmented<Value = string | number>({
    size = 'md',
    className,
    ...props
}: SegmentedProps<Value>): React.JSX.Element {
    return (
        <AntdSegmented<Value>
            {...props}
            size={sizes[size]}
            className={clsx(styles.root, styles[size], className)}
        />
    );
}
