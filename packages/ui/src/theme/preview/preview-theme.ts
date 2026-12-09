import nativeTokens from '../generated/tokens.generated.json';
import type { ThemeId } from '../theme';
import markupCss from './markup.css?raw';
import svgCss from './svg.css?raw';

export function applyIsolatedPreviewTheme(
    document: Document,
    themeId: ThemeId,
    fitSvg = false
): void {
    const theme = nativeTokens.themes[themeId];
    const values: Readonly<Record<string, string>> = theme.cssValues;
    const css = (markupCss + (fitSvg ? svgCss : '')).replace(
        /var\(\s*(--[a-z][a-z0-9-]*)\s*\)/g,
        (_expression, name: string) => {
            if (!Object.hasOwn(values, name)) {
                throw new Error(`Unknown preview CSS token: ${name}`);
            }
            return values[name];
        }
    );
    if (!css.trim() || /var\s*\(/i.test(css)) {
        throw new Error('Invalid isolated preview CSS template');
    }
    const style = document.createElement('style');
    style.dataset.previewTheme = themeId;
    style.textContent = css;
    document.documentElement.style.colorScheme = theme.mode;
    document.head.append(style);
}

export function getPreviewCanvasOptions(themeId: ThemeId): {
    readonly backgroundColor: string;
    readonly antialias: true;
} {
    return {
        backgroundColor: nativeTokens.themes[themeId].color.background,
        antialias: true,
    };
}
