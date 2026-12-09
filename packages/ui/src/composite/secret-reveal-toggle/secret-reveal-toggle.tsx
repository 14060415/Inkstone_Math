import React, { type MouseEvent } from 'react';
import { EyeIcon, EyeOffIcon } from '@inkstone/icons';
import { Button } from '../../primitives/antd-anchors';
import { Tooltip } from '../../primitives/tooltip/tooltip';

export interface SecretRevealToggleProps {
    /** 当前是否以明文显示。 */
    readonly revealed: boolean;
    /** 隐藏状态下的按钮名称（如「显示 API Key」）。 */
    readonly showLabel: string;
    /** 明文状态下的按钮名称。 */
    readonly hideLabel: string;
    readonly disabled?: boolean;
    /** 同时用气泡显示按钮名称。 */
    readonly tooltip?: boolean;
    /**
     * 切换回调。放在 Input 的 suffix 里时，Input 的外壳会把任意点击的焦点拉回输入框：
     * 需要让读屏播报按下状态就 `event.stopPropagation()`，需要继续输入就手动聚焦输入框。
     */
    readonly onToggle: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * 密钥输入框的明文切换按钮。不用 Input.Password 自带的切换：它的名称取 antd 全局 locale，
 * 会丢掉按凭据类型给的文案，且不是可聚焦的按钮。按下状态用 aria-pressed 表达。
 */
export function SecretRevealToggle({
    revealed,
    showLabel,
    hideLabel,
    disabled,
    tooltip = false,
    onToggle,
}: SecretRevealToggleProps): React.JSX.Element {
    const label = revealed ? hideLabel : showLabel;
    // 图标热区规范：16px 图标配 24px 热区，正好放进中号输入框的内容行，不撑高控件。
    const button = (
        <Button
            variant="ghost"
            size="xs"
            disabled={disabled}
            aria-label={label}
            aria-pressed={revealed}
            icon={revealed ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
            onClick={onToggle}
        />
    );
    return tooltip ? <Tooltip title={label}>{button}</Tooltip> : button;
}
