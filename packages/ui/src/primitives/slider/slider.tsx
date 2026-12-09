import React, { useState } from 'react';
import { Slider as AntdSlider, type SliderSingleProps } from 'antd';
import clsx from 'clsx';
import styles from './slider.module.css';

/** 语义类名只收对象形式：滑块自己的外观类要和调用方的类合并。 */
type SliderClassNames = Exclude<
    NonNullable<SliderSingleProps['classNames']>,
    (...args: never) => unknown
>;

export type SliderProps = Omit<SliderSingleProps, 'classNames'> & {
    readonly classNames?: SliderClassNames;
};

type SliderMarks = NonNullable<SliderProps['marks']>;
type SliderMark = SliderMarks[number];

interface SliderMarkObject {
    readonly label?: React.ReactNode;
    readonly style?: React.CSSProperties;
}

/** antd 的刻度既可以直接是文字，也可以是 `{ label, style }`。 */
function isMarkObject(mark: SliderMark): mark is SliderMarkObject {
    return (
        typeof mark === 'object' &&
        mark !== null &&
        !Array.isArray(mark) &&
        !React.isValidElement(mark)
    );
}

/**
 * 每个刻度在轨道上画一道竖线，文字挂在下方；当前值之前的刻度用已选段的颜色。画在 antd 的刻度文字里，
 * 位置与点击跳档都沿用 antd；没有文字的档位也照样画竖线。
 */
function withTicks(marks: SliderMarks, current: number): SliderMarks {
    return Object.fromEntries(
        Object.entries(marks).map(([point, mark]) => {
            const { label, style } = isMarkObject(mark)
                ? mark
                : { label: mark, style: undefined };
            return [
                point,
                {
                    style,
                    label: (
                        <span
                            className={styles.mark}
                            data-passed={Number(point) < current || undefined}
                        >
                            {label}
                        </span>
                    ),
                },
            ];
        })
    );
}

/**
 * 滑块：1px 轨道，已选段为主色，滑块是 6×12 的竖向胶囊，刻度是轨道上的短竖线。轨道颜色与粗细来自主题
 * （antd-base.ts），antd 自带的圆形滑块与刻度点在主题里关掉，改由这里画。只支持单值。
 */
export function Slider({
    classNames,
    marks,
    value,
    defaultValue,
    onChange,
    min = 0,
    ...props
}: SliderProps): React.JSX.Element {
    // 非受控时自己记住当前值，刻度才知道哪些已经划过。
    const [uncontrolled, setUncontrolled] = useState(defaultValue ?? min);
    const current = value ?? uncontrolled;

    return (
        <AntdSlider
            {...props}
            min={min}
            value={value}
            defaultValue={defaultValue}
            marks={marks ? withTicks(marks, current) : undefined}
            onChange={next => {
                setUncontrolled(next);
                onChange?.(next);
            }}
            classNames={{
                ...classNames,
                root: clsx(
                    styles.root,
                    marks && styles.withMarks,
                    classNames?.root
                ),
                handle: clsx(styles.handle, classNames?.handle),
            }}
        />
    );
}
