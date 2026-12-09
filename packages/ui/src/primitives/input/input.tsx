import React, { forwardRef } from 'react';
import {
    Input as AntdInput,
    type InputProps as AntdInputProps,
    type InputRef,
} from 'antd';
import type {
    TextAreaProps as AntdTextAreaProps,
    TextAreaRef,
} from 'antd/es/input/TextArea';
import clsx from 'clsx';
import { CircleXIcon } from '@inkstone/icons';
import { antdLocaleOf, useUILocale } from '../../theme/ui-locale';
import styles from './input.module.css';

export type { InputRef, TextAreaRef };
const sizes = { sm: 'small', md: 'middle', lg: 'large' } as const;
const variants = { field: 'outlined', bare: 'borderless' } as const;

interface FieldAppearance {
    readonly size?: keyof typeof sizes;
    /** field 带边框的常规输入；bare 无边框，嵌在自绘容器里。 */
    readonly variant?: keyof typeof variants;
}
export type InputProps = Omit<AntdInputProps, 'size' | 'variant'> &
    FieldAppearance;
export type TextAreaProps = Omit<AntdTextAreaProps, 'size' | 'variant'> &
    FieldAppearance;

type AllowClear = AntdInputProps['allowClear'];

/**
 * 清除按钮的图标换成 @inkstone/icons。antd 的清除按钮可以聚焦却没有名称，原先读屏读到的是
 * antd 图标的英文名；这里给图标加上当前 antd locale 里同一动作的文案（日期选择器的「清除」）。
 * 调用方给的 allowClear 对象（disabled、自定义图标）照常生效。
 */
export function useClearable(allowClear: AllowClear): AllowClear {
    const clearLabel = antdLocaleOf(useUILocale()).DatePicker?.lang.clear;
    if (!allowClear) return allowClear;
    return {
        clearIcon: <CircleXIcon size={14} aria-label={clearLabel} />,
        ...(allowClear === true ? {} : allowClear),
    };
}

/** 颜色、边框、内边距由 input.theme.ts 映射到 antd 组件 token；这里只补字重和单行高度档。 */
const SingleLineInput = forwardRef<InputRef, InputProps>(function Input(
    { size = 'md', variant = 'field', className, allowClear, ...props },
    ref
) {
    const clearable = useClearable(allowClear);
    return (
        <AntdInput
            {...props}
            ref={ref}
            allowClear={clearable}
            size={sizes[size]}
            variant={variants[variant]}
            className={clsx(
                styles.root,
                styles.singleLine,
                styles[size],
                className
            )}
        />
    );
});

export const TextArea = forwardRef<TextAreaRef, TextAreaProps>(
    function TextArea(
        {
            size = 'md',
            variant = 'field',
            className,
            classNames,
            maxLength,
            showCount = maxLength !== undefined,
            ...props
        },
        ref
    ) {
        return (
            <AntdInput.TextArea
                {...props}
                ref={ref}
                maxLength={maxLength}
                showCount={
                    showCount === true
                        ? {
                              formatter: ({ count, maxLength: limit }) => (
                                  <span aria-hidden="true">
                                      {limit === undefined
                                          ? count
                                          : `${count} / ${limit}`}
                                  </span>
                              ),
                          }
                        : showCount
                }
                classNames={info => {
                    const custom =
                        typeof classNames === 'function'
                            ? classNames(info)
                            : classNames;
                    const counted = props.count?.show ?? showCount;
                    return {
                        ...custom,
                        root: clsx(counted && styles.countedRoot, custom?.root),
                        textarea: clsx(
                            counted && styles.countedTextarea,
                            custom?.textarea
                        ),
                        count: clsx(styles.count, custom?.count),
                    };
                }}
                size={sizes[size]}
                variant={variants[variant]}
                className={clsx(styles.root, className)}
            />
        );
    }
);

export const Input = Object.assign(SingleLineInput, { TextArea });
