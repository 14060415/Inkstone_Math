/**
 * Progress 包装：成功 / 异常两种状态的指示换成 @inkstone/icons。
 *
 * antd 在 showInfo 时按状态画自带图标（线形是实心圆，环形是对勾 / 叉），ConfigProvider 配不到；
 * 而 `format` 一旦传入就一律显示它的返回值。所以只在这两种状态、调用方没给 `format`、文字
 * 不在进度条内部时代传图标，其余情况仍是 antd 的百分比文字。
 */
import React, { forwardRef } from 'react';
import { Progress as AntdProgress, type ProgressProps } from 'antd';
import {
    CheckIcon,
    CircleCheckIcon,
    CircleXIcon,
    XIcon,
} from '@inkstone/icons';

export type { ProgressProps };

/** 与 antd 一致：没给 status 时，进度（有 success.percent 时取它）取整后满 100 即为成功。 */
function statusOf({
    status,
    percent,
    success,
}: ProgressProps): ProgressProps['status'] {
    if (status) return status;
    return Math.trunc(success?.percent ?? percent ?? 0) >= 100
        ? 'success'
        : 'normal';
}

function statusFormat(props: ProgressProps): ProgressProps['format'] {
    if (props.percentPosition?.type === 'inner') return undefined;
    const status = statusOf(props);
    if (status !== 'success' && status !== 'exception') return undefined;
    const line = (props.type ?? 'line') === 'line';
    const Icon =
        status === 'success'
            ? line
                ? CircleCheckIcon
                : CheckIcon
            : line
              ? CircleXIcon
              : XIcon;
    // 1em 跟随 antd 按类型与尺寸给指示文字的字号；状态色由 antd 设在指示文字上。
    return () => <Icon size="1em" aria-hidden="true" />;
}

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
    function Progress({ format, ...props }, ref) {
        return (
            <AntdProgress
                {...props}
                ref={ref}
                format={format ?? statusFormat(props)}
            />
        );
    }
);
