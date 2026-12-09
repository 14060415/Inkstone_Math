import React from 'react';
import { CheckIcon, CopyIcon } from '@inkstone/icons';
import {
    StatusButton,
    type StatusButtonProps,
} from '../status-button/status-button';

export interface CopyButtonProps extends Omit<
    StatusButtonProps,
    'onAction' | 'icon' | 'succeededIcon'
> {
    /** 写入剪贴板；抛错视为复制失败。 */
    readonly onCopy: () => Promise<void> | void;
    /** 复制与对勾图标的像素尺寸；不传则跟随按钮。 */
    readonly iconSize?: number;
}

/**
 * 复制按钮：图标换对勾、前景转成功色、气泡常驻确认文案，并在 `resetAfterMs`（默认 1 秒）后复位；
 * 失败时按钮转为危险态，不谎称成功。写入剪贴板与失败日志由调用方的 `onCopy` / `onError` 负责。
 */
export function CopyButton({
    onCopy,
    iconSize,
    display = 'icon',
    resetAfterMs = 1_000,
    ...rest
}: CopyButtonProps): React.JSX.Element {
    return (
        <StatusButton
            {...rest}
            display={display}
            resetAfterMs={resetAfterMs}
            icon={<CopyIcon aria-hidden="true" size={iconSize} />}
            succeededIcon={<CheckIcon aria-hidden="true" size={iconSize} />}
            onAction={onCopy}
        />
    );
}
