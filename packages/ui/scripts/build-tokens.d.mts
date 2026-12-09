/** Restricted project token generator API; all values resolve before rendering. */
export type TokenType =
    | 'color'
    | 'dimension'
    | 'fontFamily'
    | 'number'
    | 'duration'
    | 'cubicBezier'
    | 'shadow'
    | 'gradient';
export interface ResolvedToken {
    readonly value: string;
    readonly type: TokenType;
    readonly source: string;
    readonly description?: string;
}
export interface ResolvedTheme {
    readonly id: string;
    readonly label: string;
    readonly mode: 'light' | 'dark';
    readonly status: string;
    readonly values: ReadonlyMap<string, ResolvedToken>;
}
export function loadThemes(tokensDir: string): Promise<ResolvedTheme[]>;
export function renderCss(themes: readonly ResolvedTheme[]): string;
export function renderJson(themes: readonly ResolvedTheme[]): string;
export function formatted(file: string, source: string): Promise<string>;
