import generated from '../../theme/generated/tokens.generated.json';
import type { ThemeConfig } from 'antd';

/**
 * 表单输入类控件（Input / TextArea / SearchInput / InputNumber / DatePicker / TimePicker）共用的
 * 边框状态：默认 --border，悬停取同色相深一级的 --border-strong，聚焦只把 1px 边框换成 --input，
 * 不加外发光（activeShadow 一律 none）。错误 / 警告态聚焦同样不发光，边框保持状态色。
 */
export function createControlBorderStates(
    tokens: typeof generated.themes.light
) {
    return {
        hoverBorderColor: tokens.color.borderStrong,
        activeBorderColor: tokens.color.input,
        activeShadow: 'none',
        errorActiveShadow: 'none',
        warningActiveShadow: 'none',
    };
}

export function createInputTheme(tokens: typeof generated.themes.light) {
    return {
        ...createControlBorderStates(tokens),
        borderRadius: tokens.radius.md,
        borderRadiusSM: tokens.radius.md,
        borderRadiusLG: tokens.radius.md,
        colorTextPlaceholder: tokens.color.mutedForeground,
        hoverBg: tokens.color.card,
        activeBg: tokens.color.card,
        colorError: tokens.color.errorBorder,
        colorErrorBorderHover: tokens.color.errorBorder,
        colorErrorAffix: tokens.color.error,
        colorWarning: tokens.color.statusWarningBorder,
        colorWarningBorderHover: tokens.color.statusWarningBorder,
        colorWarningAffix: tokens.color.statusWarningForeground,
        paddingInline: tokens.spacing['12'],
        paddingInlineSM: tokens.spacing['8'],
        paddingInlineLG: tokens.spacing['16'],
        paddingBlock: tokens.spacing['6'],
        paddingBlockSM: tokens.spacing['4'],
        paddingBlockLG: tokens.spacing['8'],
    } satisfies NonNullable<ThemeConfig['components']>['Input'];
}
