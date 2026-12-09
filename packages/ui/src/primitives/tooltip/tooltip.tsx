import React, { forwardRef } from 'react';
import {
    Tooltip as AntdTooltip,
    type TooltipProps as AntdTooltipProps,
    type TooltipRef,
} from 'antd';
import clsx from 'clsx';
import styles from './tooltip.module.css';

const appearances = {
    standard: styles.standard,
    compact: styles.compact,
    preview: styles.preview,
    help: styles.help,
} as const;

// motionName 置空：rc-motion 没有 motionName 时直接显隐，不做缩放淡入淡出。
const NO_MOTION = { motionName: '' };

export type UiTooltipProps = Omit<AntdTooltipProps, 'motion'> & {
    /** 内容版式：standard 普通说明；compact 单行短标签；preview 大字号预览；help 多行帮助说明。 */
    readonly appearance?: keyof typeof appearances;
};

/**
 * 基础外观（浮层底、边框、阴影、无箭头）由 UIProviders 经 ConfigProvider 挂到所有 antd Tooltip，
 * 这里只追加版式；调用方仍可用 classNames 语义槽补自己的类。
 */
export const Tooltip = forwardRef<TooltipRef, UiTooltipProps>(function Tooltip(
    { appearance = 'standard', classNames, ...props },
    ref
) {
    return (
        <AntdTooltip
            // motion 已从 UiTooltipProps 去掉，展开的 props 不会覆盖它。
            motion={NO_MOTION}
            {...props}
            ref={ref}
            classNames={info => {
                const own =
                    typeof classNames === 'function'
                        ? classNames(info)
                        : classNames;
                return {
                    ...own,
                    root: clsx(appearances[appearance], own?.root),
                };
            }}
        />
    );
});
