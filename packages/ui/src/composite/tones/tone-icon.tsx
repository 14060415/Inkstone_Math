import React from 'react';
import {
    CircleAlertIcon,
    CircleCheckIcon,
    CircleXIcon,
    type IconComponent,
    InfoIcon,
} from '@inkstone/icons';
import type { Tone } from './tones';

/** 带底色的提示（Callout、Banner）用到的语气。 */
export type SurfaceTone = Extract<
    Tone,
    'neutral' | 'info' | 'success' | 'warning' | 'error'
>;

const TONE_ICONS: Record<SurfaceTone, IconComponent> = {
    neutral: InfoIcon,
    info: InfoIcon,
    success: CircleCheckIcon,
    warning: CircleAlertIcon,
    error: CircleXIcon,
};

/** `icon` 为 true 时按语气给 16px 图标，false 不显示，传节点就原样用。 */
export function toneIcon(
    tone: SurfaceTone,
    icon: boolean | React.ReactNode
): React.ReactNode {
    if (icon === false) return null;
    if (icon !== true) return icon;
    const Icon = TONE_ICONS[tone];
    return <Icon size={16} aria-hidden="true" />;
}

/** 图标位：有图标时包一层 span（类名由调用方给），没有就不渲染。 */
export function ToneIconSlot({
    tone,
    icon,
    className,
}: {
    readonly tone: SurfaceTone;
    readonly icon: boolean | React.ReactNode;
    readonly className?: string;
}): React.JSX.Element | null {
    const node = toneIcon(tone, icon);
    return node ? <span className={className}>{node}</span> : null;
}
