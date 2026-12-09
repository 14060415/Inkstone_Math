import generated from './generated/tokens.generated.json';

/** 应用级层叠顺序（z-index），与主题无关；源在 packages/ui/tokens/ 的 layer 组。 */
export const layers = generated.themes.light.layer;
export type LayerKey = keyof typeof layers;
export const layerCssVars = generated.cssVars.layer;
