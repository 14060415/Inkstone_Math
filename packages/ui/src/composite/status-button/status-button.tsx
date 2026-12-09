import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, type ButtonProps } from '../../primitives/antd-anchors';
import { Tooltip, type UiTooltipProps } from '../../primitives/tooltip/tooltip';
import { LoadingIcon } from '../loading-icon/loading-icon';

export type StatusButtonStatus = 'idle' | 'pending' | 'succeeded' | 'failed';

/** `onAction` 可返回 `'idle'` 表示动作被取消（如用户关闭了保存对话框），按钮直接复位。 */
export type StatusButtonOutcome = 'succeeded' | 'idle';

export interface StatusButtonProps extends Omit<
    ButtonProps,
    'onClick' | 'loading' | 'children' | 'danger' | 'feedback' | 'aria-label'
> {
    /** 执行动作；抛错视为失败。 */
    readonly onAction: () =>
        | Promise<StatusButtonOutcome | void>
        | StatusButtonOutcome
        | void;
    readonly label: string;
    readonly succeededLabel: string;
    readonly failedLabel?: string;
    /** 执行中的名称；不传则沿用 label。执行中图标换成旋转的加载图标。 */
    readonly pendingLabel?: string;
    /** label：图标 + 文字，文字随状态变化并播报；icon：只有图标，名称经 aria-label 与气泡给出。 */
    readonly display?: 'label' | 'icon';
    /** 图标提示的局部挂载配置；不传时沿用 Tooltip 默认行为。 */
    readonly tooltipProps?: Pick<UiTooltipProps, 'getPopupContainer'>;
    /** 成功态替换的图标（如对勾）。 */
    readonly succeededIcon?: ReactNode;
    /** 结果态保持多久后复位；不传则保持到下一次操作。 */
    readonly resetAfterMs?: number;
    /** 执行中禁止再次触发（导出这类不应并发的动作）。 */
    readonly disableWhilePending?: boolean;
    readonly onError?: (cause: unknown) => void;
}

/**
 * 带结果反馈的动作按钮（复制、导出……）：执行中、成功、失败三种瞬时状态与复位计时、
 * 过期结果的丢弃、卸载清理都在这里，业务侧只提供动作本身与各状态文案。
 */
export function StatusButton({
    onAction,
    label,
    succeededLabel,
    failedLabel,
    pendingLabel,
    display = 'label',
    tooltipProps,
    icon,
    succeededIcon,
    resetAfterMs,
    disableWhilePending = false,
    onError,
    disabled,
    ...buttonProps
}: StatusButtonProps): React.JSX.Element {
    const [status, setStatus] = useState<StatusButtonStatus>('idle');
    const generationRef = useRef(0);
    const resetTimerRef = useRef<number | null>(null);

    const clearResetTimer = (): void => {
        if (resetTimerRef.current === null) return;
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
    };

    useEffect(
        () => () => {
            generationRef.current += 1;
            clearResetTimer();
        },
        []
    );

    const settle = (generation: number, next: StatusButtonStatus): void => {
        if (generationRef.current !== generation) return;
        setStatus(next);
        clearResetTimer();
        if (next !== 'idle' && resetAfterMs !== undefined) {
            resetTimerRef.current = window.setTimeout(() => {
                resetTimerRef.current = null;
                if (generationRef.current === generation) setStatus('idle');
            }, resetAfterMs);
        }
    };

    const run = async (): Promise<void> => {
        const generation = ++generationRef.current;
        clearResetTimer();
        setStatus('pending');
        try {
            const outcome = await onAction();
            settle(generation, outcome === 'idle' ? 'idle' : 'succeeded');
        } catch (cause) {
            onError?.(cause);
            settle(generation, 'failed');
        }
    };

    const currentLabel =
        status === 'succeeded'
            ? succeededLabel
            : status === 'failed'
              ? (failedLabel ?? label)
              : status === 'pending'
                ? (pendingLabel ?? label)
                : label;
    // 不用 antd 的 loading：它的图标带英文 aria-label，会混进按钮名称。
    const currentIcon =
        status === 'pending' ? (
            <LoadingIcon />
        ) : status === 'succeeded' && succeededIcon ? (
            succeededIcon
        ) : (
            icon
        );
    const button = (
        <Button
            {...buttonProps}
            icon={currentIcon}
            feedback={status === 'succeeded' ? 'success' : undefined}
            disabled={disabled || (disableWhilePending && status === 'pending')}
            danger={status === 'failed'}
            aria-busy={status === 'pending' || undefined}
            aria-label={display === 'icon' ? currentLabel : undefined}
            onClick={() => void run()}
        >
            {display === 'label' ? (
                <span aria-live="polite">{currentLabel}</span>
            ) : null}
        </Button>
    );
    return display === 'icon' ? (
        // 成功后气泡常驻，直到按钮复位。
        <Tooltip
            {...tooltipProps}
            title={currentLabel}
            open={status === 'succeeded' ? true : undefined}
        >
            {button}
        </Tooltip>
    ) : (
        button
    );
}
