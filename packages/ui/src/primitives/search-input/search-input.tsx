/**
 * 搜索框，对应设计系统「搜索框」Medium（Figma 393:1264）：高 32、前置 16px 搜索图标、有值时显示清除按钮。
 * 尺寸、图标和清除按钮都是固定的，调用方不传 size、variant、prefix 或 allowClear。
 *
 * 默认、悬停、聚焦、有值和禁用五个状态的颜色写在 search-input.module.css；聚焦边框和去掉外发光由
 * input.theme.ts 统一处理。清除按钮的名称沿用 ui Input 的做法，取当前 antd locale 里的「清除」。
 */
import React, { forwardRef, useState } from 'react';
import {
    Input as AntdInput,
    type InputProps as AntdInputProps,
    type InputRef,
} from 'antd';
import clsx from 'clsx';
import { SearchIcon, XIcon } from '@inkstone/icons';
import { antdLocaleOf, useUILocale } from '../../theme/ui-locale';
import styles from './search-input.module.css';

export type SearchInputProps = Omit<
    AntdInputProps,
    | 'size'
    | 'variant'
    | 'prefix'
    | 'suffix'
    | 'allowClear'
    | 'addonBefore'
    | 'addonAfter'
    | 'classNames'
    | 'styles'
>;

export const SearchInput = forwardRef<InputRef, SearchInputProps>(
    function SearchInput({ className, onChange, ...props }, ref) {
        const clearLabel = antdLocaleOf(useUILocale()).DatePicker?.lang.clear;
        // antd 在没有值时只把清除按钮设成不可见，按钮和间距仍占位、挤短占位文字；
        // 这里按 antd 显示清除按钮的同一条件判断，不显示时整个后缀不参与布局。
        const [uncontrolledValue, setUncontrolledValue] = useState(
            props.defaultValue ?? ''
        );
        const value =
            props.value === undefined ? uncontrolledValue : props.value;
        const clearShown =
            value !== null &&
            String(value).length > 0 &&
            !props.disabled &&
            !props.readOnly;
        return (
            <AntdInput
                {...props}
                ref={ref}
                onChange={event => {
                    if (props.value === undefined)
                        setUncontrolledValue(event.target.value);
                    onChange?.(event);
                }}
                className={clsx(styles.root, className)}
                classNames={{
                    prefix: styles.prefix,
                    input: styles.input,
                    suffix: clsx(
                        styles.suffix,
                        !clearShown && styles.suffixIdle
                    ),
                    clear: styles.clear,
                }}
                prefix={<SearchIcon size={16} aria-hidden="true" />}
                allowClear={{
                    clearIcon: (
                        <span className={styles.clearMark}>
                            {/* 设计稿关闭图形 8px、线宽 1px：lucide X 取 10px 时叉的跨度正好 5px，线宽按绝对值给。 */}
                            <XIcon
                                size={10}
                                strokeWidth={1}
                                absoluteStrokeWidth
                                aria-label={clearLabel}
                            />
                        </span>
                    ),
                }}
            />
        );
    }
);
