import React, { forwardRef } from 'react';
import {
    Popover as AntdPopover,
    type PopoverProps as AntdPopoverProps,
    type TooltipRef,
} from 'antd';
import clsx from 'clsx';
import styles from './popover.module.css';

const appearances = {
    standard: undefined,
    content: styles.flush,
    bare: styles.bare,
} as const;

export type PopoverProps = AntdPopoverProps & {
    /** standard 带内边距的浮层；content 内容自带版式、去掉内边距；bare 连外框也去掉，内容自绘整块。 */
    readonly appearance?: keyof typeof appearances;
};

/** 基础外观由 UIProviders 经 ConfigProvider 挂到所有 antd Popover，这里只追加版式。 */
export const Popover = forwardRef<TooltipRef, PopoverProps>(function Popover(
    { appearance = 'standard', classNames, ...props },
    ref
) {
    return (
        <AntdPopover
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
