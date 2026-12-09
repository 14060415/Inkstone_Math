import generated from '../../theme/generated/tokens.generated.json';
import type { ThemeConfig } from 'antd';

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * 选中块要比轨道更「浮」：card 比 muted 轨道亮时直接用 card，否则用 accent-active，
 * 与轨道和悬停项的 accent 底区分。按色值判断而非主题 id，Token Playground 覆盖后同样成立。
 */
function selectedBg(tokens: typeof generated.themes.light): string {
    const { card, muted, accentActive } = tokens.color;
    return luminance(card) > luminance(muted) ? card : accentActive;
}

export function createSegmentedTheme(tokens: typeof generated.themes.light) {
    return {
        trackBg: tokens.color.muted,
        trackPadding: tokens.spacing['2'],
        itemColor: tokens.color.mutedForeground,
        itemHoverColor: tokens.color.foreground,
        itemHoverBg: tokens.color.accent,
        itemActiveBg: tokens.color.accentActive,
        itemSelectedBg: selectedBg(tokens),
        itemSelectedColor: tokens.color.foreground,
        colorBgLayout: tokens.color.muted,
        controlPaddingHorizontal: tokens.spacing['12'],
        controlPaddingHorizontalSM: tokens.spacing['8'],
    } satisfies NonNullable<ThemeConfig['components']>['Segmented'];
}
