import generated from './generated/tokens.generated.json';

export type ThemeId = keyof typeof generated.themes;
export type ThemeMode = 'light' | 'dark';
export interface ThemeInfo {
    readonly id: ThemeId;
    readonly label: string;
    readonly mode: ThemeMode;
    readonly status: string;
}
export type ThemeValues = typeof generated.themes.light;
export const DEFAULT_THEME_ID: ThemeId = 'light';

export function isThemeId(value: unknown): value is ThemeId {
    return typeof value === 'string' && Object.hasOwn(generated.themes, value);
}

export const themes: readonly ThemeInfo[] = Object.keys(generated.themes)
    .filter(isThemeId)
    .map(id => {
        const { label, mode, status } = generated.themes[id];
        if (mode !== 'light' && mode !== 'dark')
            throw new Error(`Invalid theme mode: ${mode}`);
        return { id, label, mode, status };
    });
