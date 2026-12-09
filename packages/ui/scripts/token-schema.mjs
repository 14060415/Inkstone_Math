/** 项目 token 语法：DTCG 风格的受限子集，只描述生成器真正支持的类型。 */
export const TOKEN_GROUPS = {
    color: { cssPrefix: '', key: 'color', type: 'color' },
    radius: { cssPrefix: 'radius-', key: 'radius', type: 'dimension' },
    'control-height': {
        cssPrefix: 'control-height-',
        key: 'controlHeight',
        type: 'dimension',
    },
    'font-size': {
        cssPrefix: 'font-size-',
        key: 'fontSize',
        type: 'dimension',
    },
    'font-family': {
        cssPrefix: 'font-',
        key: 'fontFamily',
        type: 'fontFamily',
    },
    'letter-spacing': {
        cssPrefix: 'letter-spacing-',
        key: 'letterSpacing',
        type: 'dimension',
    },
    layout: { cssPrefix: 'layout-', key: 'layout', type: 'dimension' },
    spacing: { cssPrefix: 'spacing-', key: 'spacing', type: 'dimension' },
    dimension: { cssPrefix: 'dimension-', key: 'dimension', type: 'dimension' },
    'font-weight': {
        cssPrefix: 'font-weight-',
        key: 'fontWeight',
        type: 'number',
    },
    'line-height': {
        cssPrefix: 'line-height-',
        key: 'lineHeight',
        type: 'number',
    },
    opacity: { cssPrefix: 'opacity-', key: 'opacity', type: 'number' },
    number: { cssPrefix: 'number-', key: 'number', type: 'number' },
    duration: { cssPrefix: 'duration-', key: 'duration', type: 'duration' },
    easing: { cssPrefix: 'easing-', key: 'easing', type: 'cubicBezier' },
    shadow: { cssPrefix: 'shadow-', key: 'shadow', type: 'shadow' },
    gradient: { cssPrefix: 'gradient-', key: 'gradient', type: 'gradient' },
    layer: { cssPrefix: 'layer-', key: 'layer', type: 'number' },
};
export const TOKEN_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
export const ALIAS = /^\{([a-z][a-z-]*)\.([a-z0-9]+(?:-[a-z0-9]+)*)\}$/u;
/** gradient 模板里的颜色引用，如 `{color.card}`。 */
const COLOR_REFERENCE = /\{color\.([a-z0-9]+(?:-[a-z0-9]+)*)\}/gu;
export const PX = /^(-?\d+(?:\.\d+)?)px$/u;
const DIMENSION = /^(-?\d+(?:\.\d+)?)(px|em)$/u;
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/iu;
const FAMILIES = new Set([
    'serif',
    'sans-serif',
    'monospace',
    'system-ui',
    'ui-monospace',
    '-apple-system',
    'BlinkMacSystemFont',
]);
export const camel = name =>
    name.replace(/-([a-z])/gu, (_, char) => char.toUpperCase());
export function cssVar(key) {
    const [group, name] = key.split('/');
    return `--${TOKEN_GROUPS[group].cssPrefix}${name}`;
}
export function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function fail(context, type) {
    throw new Error(`${context} 的取值不是合法的 ${type}`);
}
function exactFields(value, fields) {
    return (
        isRecord(value) && Object.keys(value).every(key => fields.includes(key))
    );
}
function colorValue(raw, context) {
    if (typeof raw === 'string' && HEX.test(raw)) return raw.toLowerCase();
    if (
        !exactFields(raw, ['hex', 'alpha']) ||
        typeof raw.hex !== 'string' ||
        !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu.test(raw.hex) ||
        typeof raw.alpha !== 'number' ||
        !Number.isFinite(raw.alpha) ||
        raw.alpha < 0 ||
        raw.alpha > 1
    )
        fail(context, 'color');
    const hex = raw.hex.slice(1),
        full =
            hex.length === 3 ? [...hex].map(char => char + char).join('') : hex;
    const rgb = [0, 2, 4].map(index =>
        parseInt(full.slice(index, index + 2), 16)
    );
    return `rgba(${rgb.join(', ')}, ${raw.alpha})`;
}
export function validateResolvedGroup(group, value, context) {
    if (TOKEN_GROUPS[group].type === 'dimension') {
        const dimension = DIMENSION.exec(value);
        if (
            !dimension ||
            (group === 'letter-spacing'
                ? dimension[2] !== 'em'
                : dimension[2] !== 'px')
        )
            fail(context, `${group} dimension unit`);
        if (group !== 'letter-spacing' && Number(dimension[1]) < 0)
            fail(context, 'non-negative dimension');
    }
    if (
        group === 'layer' &&
        (!Number.isInteger(Number(value)) ||
            Number(value) < 0 ||
            Number(value) > 2147483647)
    )
        fail(context, 'layer');
    if (group === 'opacity' && (Number(value) < 0 || Number(value) > 1))
        fail(context, 'opacity');
    if (group === 'font-weight' && (Number(value) < 1 || Number(value) > 1000))
        fail(context, 'font-weight');
    if (group === 'line-height' && Number(value) <= 0)
        fail(context, 'line-height');
}
/** 把原始值规范成 CSS 值；alias 由 resolveField 回调解析（含 shadow 的颜色字段与 gradient 模板里的颜色引用）。 */
export function concreteValue(type, raw, context, resolveField) {
    if (type === 'color') return colorValue(raw, context);
    if (type === 'dimension') {
        if (typeof raw !== 'string' || !DIMENSION.test(raw))
            fail(context, type);
        const [, number, unit] = DIMENSION.exec(raw);
        return `${Number(number)}${unit}`;
    }
    if (type === 'number') {
        if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0)
            fail(context, type);
        return String(raw);
    }
    if (type === 'duration') {
        if (typeof raw !== 'string' || !/^\d+(?:\.\d+)?ms$/u.test(raw))
            fail(context, type);
        return `${Number(raw.slice(0, -2))}ms`;
    }
    if (type === 'cubicBezier') {
        if (
            !Array.isArray(raw) ||
            raw.length !== 4 ||
            !raw.every(
                value => typeof value === 'number' && Number.isFinite(value)
            ) ||
            raw[0] < 0 ||
            raw[0] > 1 ||
            raw[2] < 0 ||
            raw[2] > 1
        )
            fail(context, type);
        return `cubic-bezier(${raw.join(', ')})`;
    }
    if (type === 'fontFamily') {
        const names = Array.isArray(raw) ? raw : [raw];
        if (
            names.length === 0 ||
            !names.every(
                name =>
                    typeof name === 'string' &&
                    name.trim() === name &&
                    name !== '' &&
                    !/['",;{}\\\r\n]/u.test(name)
            ) ||
            !FAMILIES.has(names.at(-1))
        )
            fail(context, type);
        return names
            .map(name => (FAMILIES.has(name) ? name : `'${name}'`))
            .join(', ');
    }
    if (type === 'shadow') {
        const layers = Array.isArray(raw) ? raw : [raw];
        if (layers.length === 0) fail(context, type);
        return layers
            .map((layer, index) => {
                const layerContext = `${context}.${index}`;
                if (
                    !exactFields(layer, [
                        'color',
                        'offsetX',
                        'offsetY',
                        'blur',
                        'spread',
                        'inset',
                    ]) ||
                    ['color', 'offsetX', 'offsetY', 'blur', 'spread'].some(
                        field => layer[field] === undefined
                    ) ||
                    (layer.inset !== undefined &&
                        typeof layer.inset !== 'boolean')
                )
                    fail(layerContext, type);
                const length = field => {
                    const value = resolveField(
                        'dimension',
                        layer[field],
                        `${layerContext}.${field}`
                    );
                    if (!PX.test(value))
                        fail(`${layerContext}.${field}`, 'shadow length');
                    if (field === 'blur' && Number(PX.exec(value)[1]) < 0)
                        fail(layerContext, 'shadow blur');
                    return value;
                };
                const color = resolveField(
                    'color',
                    layer.color,
                    `${layerContext}.color`
                );
                return `${layer.inset ? 'inset ' : ''}${length('offsetX')} ${length('offsetY')} ${length('blur')} ${length('spread')} ${color}`;
            })
            .join(', ');
    }
    if (type === 'gradient') {
        // 共享装饰渐变直接写 CSS 表达式；颜色必须经 {color.*} 引用，字面量只允许 transparent。
        if (
            typeof raw !== 'string' ||
            !/^(?:repeating-)?(?:linear|radial)-gradient\(/u.test(raw) ||
            /#|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|var\(/iu.test(
                raw.replace(/color-mix\(/gu, '')
            )
        )
            fail(context, type);
        return raw.replace(COLOR_REFERENCE, (_, name) =>
            resolveField('color', `{color.${name}}`, context)
        );
    }
    fail(context, type);
}
