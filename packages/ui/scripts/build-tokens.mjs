/**
 * 从 packages/ui/tokens/ 生成 CSS 变量（tokens.css）与 JSON 投影（tokens.generated.json）。
 * --check compares every artifact; --tokens-dir / --out-dir isolate test fixtures.
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'oxfmt';
import {
    ALIAS,
    PX,
    TOKEN_GROUPS,
    TOKEN_NAME,
    camel,
    concreteValue,
    cssVar,
    isRecord,
    validateResolvedGroup,
} from './token-schema.mjs';

const EXTENSION = 'com.inkstone.theme';
const REPOSITORY_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const HEADER =
    '由 packages/ui/scripts/build-tokens.mjs 从 packages/ui/tokens/ 生成，勿手改；改 token 后运行 pnpm tokens:build。';

function flatten(file, json) {
    if (!isRecord(json)) throw new Error(`${file}: token 文件必须是对象`);
    if (
        Object.keys(json).some(
            key =>
                key.startsWith('$') &&
                !['$description', '$extensions'].includes(key)
        ) ||
        !isRecord(json.$extensions) ||
        Object.keys(json.$extensions).some(key => key !== EXTENSION)
    )
        throw new Error(`${file}: 包含未知主题元数据`);
    const meta = json.$extensions?.[EXTENSION];
    if (
        !isRecord(meta) ||
        typeof meta.id !== 'string' ||
        !TOKEN_NAME.test(meta.id)
    ) {
        throw new Error(`${file}: 缺少或非法 $extensions["${EXTENSION}"].id`);
    }
    if (
        Object.keys(meta).some(
            key =>
                ![
                    'id',
                    'label',
                    'mode',
                    'status',
                    'extends',
                    'scopes',
                ].includes(key)
        ) ||
        ['label', 'status'].some(
            key => meta[key] !== undefined && typeof meta[key] !== 'string'
        )
    )
        throw new Error(`${file}: 主题元数据格式非法`);
    if (meta.mode !== undefined && !['light', 'dark'].includes(meta.mode))
        throw new Error(`${file}: mode 只能是 light 或 dark`);
    if (
        meta.extends !== undefined &&
        (typeof meta.extends !== 'string' || !TOKEN_NAME.test(meta.extends))
    )
        throw new Error(`${file}: 非法 extends`);
    if (meta.scopes !== undefined) {
        if (!isRecord(meta.scopes))
            throw new Error(`${file}: scopes 必须是对象`);
        for (const [name, mappings] of Object.entries(meta.scopes)) {
            if (!TOKEN_NAME.test(name) || !isRecord(mappings))
                throw new Error(`${file}: 非法 token scope「${name}」`);
            for (const [target, source] of Object.entries(mappings)) {
                if (
                    !ALIAS.test(`{${target}}`) ||
                    typeof source !== 'string' ||
                    !ALIAS.test(source)
                )
                    throw new Error(`${file}: scope「${name}」别名格式非法`);
            }
        }
    }
    const values = new Map();
    for (const [group, body] of Object.entries(json)) {
        if (group.startsWith('$')) continue;
        if (!Object.hasOwn(TOKEN_GROUPS, group))
            throw new Error(`${file}: 未知 token 组「${group}」`);
        const schema = TOKEN_GROUPS[group];
        if (
            !isRecord(body) ||
            (body.$type !== undefined && body.$type !== schema.type)
        )
            throw new Error(`${file}: ${group} 的 $type 必须是 ${schema.type}`);
        for (const [name, token] of Object.entries(body)) {
            if (name.startsWith('$')) {
                if (!['$type', '$description'].includes(name))
                    throw new Error(
                        `${file}: ${group} 包含未知组元数据 ${name}`
                    );
                continue;
            }
            const context = `${file}: ${group}.${name}`;
            if (!TOKEN_NAME.test(name))
                throw new Error(`${context} 的名称非法`);
            if (!isRecord(token) || token.$value === undefined)
                throw new Error(`${context} 缺少 $value`);
            if (
                Object.keys(token).some(
                    key => !['$value', '$type', '$description'].includes(key)
                )
            )
                throw new Error(`${context} 包含未知 token 字段`);
            if (token.$type !== undefined && token.$type !== schema.type)
                throw new Error(`${context} 的 $type 必须是 ${schema.type}`);
            if (
                token.$description !== undefined &&
                typeof token.$description !== 'string'
            )
                throw new Error(`${context} 的 $description 必须是字符串`);
            values.set(`${group}/${name}`, {
                raw: token.$value,
                type: schema.type,
                description: token.$description,
                source: `${file}#${group}.${name}`,
            });
        }
    }
    return { file, meta, values };
}

function resolveTokens(rawValues, themeId, palette) {
    const resolved = new Map();
    const resolve = (key, chain = []) => {
        if (resolved.has(key)) return resolved.get(key);
        const token = rawValues.get(key);
        if (!token)
            throw new Error(
                `主题 ${themeId}: token alias「${key.replace('/', '.')}」不存在`
            );
        if (chain.includes(key))
            throw new Error(`token alias 成环：${[...chain, key].join(' → ')}`);
        const [group] = key.split('/');
        const context = `${token.source}:`;
        const field = (type, raw, fieldContext) => {
            // {hex, alpha} 透明色的 hex 允许 alias：先解析成不透明色，再走常规校验。
            if (
                type === 'color' &&
                isRecord(raw) &&
                typeof raw.hex === 'string'
            )
                return concreteValue(
                    type,
                    {
                        ...raw,
                        hex: field('color', raw.hex, `${fieldContext}.hex`),
                    },
                    fieldContext,
                    field
                );
            if (typeof raw === 'string' && raw.startsWith('palette:')) {
                const reference =
                    /^palette:([a-z][a-z-]*)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/u.exec(
                        raw
                    );
                if (type !== 'color' || !reference)
                    throw new Error(`${fieldContext} 非法色板引用：${raw}`);
                const swatch = palette?.color?.[reference[1]]?.[reference[2]];
                if (!isRecord(swatch) || swatch.$type !== 'color')
                    throw new Error(`${fieldContext} 色板引用不存在：${raw}`);
                return concreteValue(
                    'color',
                    swatch.$value,
                    fieldContext,
                    field
                );
            }
            const alias = typeof raw === 'string' ? ALIAS.exec(raw) : null;
            if (alias) {
                const targetKey = `${alias[1]}/${alias[2]}`;
                const target = resolve(targetKey, [...chain, key]);
                if (target.type !== type)
                    throw new Error(
                        `${fieldContext} alias 类型不匹配：${type} → ${target.type}`
                    );
                return target.value;
            }
            return concreteValue(type, raw, fieldContext, field);
        };
        const value = field(token.type, token.raw, context);
        validateResolvedGroup(group, value, context);
        const result = {
            value,
            type: token.type,
            source: token.source,
            ...(token.description ? { description: token.description } : {}),
        };
        resolved.set(key, result);
        return result;
    };
    return new Map([...rawValues.keys()].map(key => [key, resolve(key)]));
}

/** Theme inheritance reuses non-color values; every dark theme declares its own complete color set. */
export async function loadThemes(tokensDir) {
    const relativeRoot = path.relative(REPOSITORY_ROOT, tokensDir);
    const sourceRoot =
        relativeRoot.startsWith('..') || path.isAbsolute(relativeRoot)
            ? 'tokens'
            : relativeRoot.split(path.sep).join('/');
    const read = async relative =>
        flatten(
            `${sourceRoot}/${relative}`,
            JSON.parse(await readFile(path.join(tokensDir, relative), 'utf8'))
        );
    const palette = await readFile(
        path.join(tokensDir, 'palette.raw.json'),
        'utf8'
    )
        .then(JSON.parse)
        .catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return undefined;
        });
    const base = await read('base.tokens.json');
    if (base.meta.extends !== undefined)
        throw new Error('base 主题不能 extends 其他主题');
    if ((base.meta.mode ?? 'light') !== 'light')
        throw new Error('base 主题必须是 light mode');
    const names = new Map();
    for (const key of base.values.keys()) {
        const name = cssVar(key);
        if (names.has(name))
            throw new Error(
                `CSS token 命名冲突：${names.get(name)} 与 ${key} → ${name}`
            );
        names.set(name, key);
    }
    let files;
    try {
        files = await readdir(path.join(tokensDir, 'themes'));
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        files = [];
    }
    const sources = new Map([[base.meta.id, base]]);
    for (const name of files
        .filter(name => name.endsWith('.tokens.json'))
        .sort()) {
        const theme = await read(`themes/${name}`);
        if (theme.meta.scopes !== undefined)
            throw new Error(`${theme.file}: scopes 只能在 base 中定义`);
        if (sources.has(theme.meta.id))
            throw new Error(`${theme.file}: 主题 id「${theme.meta.id}」重复`);
        for (const key of theme.values.keys()) {
            if (!base.values.has(key))
                throw new Error(
                    `${theme.file}: ${key.replace('/', '.')} 不在 base 中，主题只能覆盖已有 token`
                );
        }
        sources.set(theme.meta.id, theme);
    }
    const inherited = new Map();
    const resolve = (id, chain = []) => {
        if (inherited.has(id)) return inherited.get(id);
        const source = sources.get(id);
        if (!source)
            throw new Error(`主题「${chain.at(-1)}」继承的「${id}」不存在`);
        if (chain.includes(id))
            throw new Error(`主题继承成环：${[...chain, id].join(' → ')}`);
        const parent =
            id === base.meta.id
                ? new Map()
                : resolve(source.meta.extends ?? base.meta.id, [...chain, id]);
        const values = new Map(parent);
        for (const [key, token] of source.values) {
            const baseToken = base.values.get(key);
            values.set(key, {
                ...token,
                description: token.description ?? baseToken.description,
            });
        }
        if (source.meta.mode === 'dark') {
            for (const [key, token] of base.values) {
                if (token.type === 'color' && !source.values.has(key))
                    throw new Error(
                        `${source.file}: dark 主题必须显式声明颜色 ${key.replace('/', '.')}`
                    );
            }
        }
        inherited.set(id, values);
        return values;
    };
    const ids = [
        base.meta.id,
        ...[...sources.keys()].filter(id => id !== base.meta.id).sort(),
    ];
    const themes = ids.map(id => {
        const source = sources.get(id);
        return {
            id,
            label: source.meta.label ?? id,
            mode: source.meta.mode ?? 'light',
            status: source.meta.status ?? 'draft',
            values: resolveTokens(resolve(id), id, palette),
            scopes: base.meta.scopes,
        };
    });
    for (const theme of themes.slice(1)) {
        for (const [key, token] of theme.values) {
            const baseToken = themes[0].values.get(key);
            if (key.startsWith('layer/') && token.value !== baseToken.value)
                throw new Error(`${token.source}: layer 不得随主题改变`);
        }
    }
    return themes;
}

function layerVars(themes) {
    const values = [...themes[0].values].filter(([key]) =>
        key.startsWith('layer/')
    );
    if (!values.length) throw new Error('token 源缺少 layer 组；禁止手写补值');
    return values.map(([key, token]) => [cssVar(key), Number(token.value)]);
}

export function renderCss(themes) {
    const layers = layerVars(themes);
    const blocks = themes.map((theme, index) => {
        const selector =
            index === 0
                ? `:root,\n[data-theme='${theme.id}']`
                : `[data-theme='${theme.id}']`;
        const lines = [...theme.values]
            .filter(([key]) => !key.startsWith('layer/'))
            .map(([key, { value }]) => `    ${cssVar(key)}: ${value};`);
        return `${selector} {\n    color-scheme: ${theme.mode};\n${lines.join('\n')}\n}`;
    });
    for (const [name, mappings] of Object.entries(themes[0].scopes ?? {})) {
        const lines = Object.entries(mappings).map(([target, source]) => {
            const targetKey = target.replace('.', '/');
            const sourceKey = source.slice(1, -1).replace('.', '/');
            const targetToken = themes[0].values.get(targetKey);
            const sourceToken = themes[0].values.get(sourceKey);
            if (
                !targetToken ||
                !sourceToken ||
                targetToken.type !== sourceToken.type ||
                targetKey.startsWith('layer/') ||
                Object.hasOwn(mappings, source.slice(1, -1))
            )
                throw new Error(
                    `scope「${name}」别名缺失、类型不匹配、改写 layer 或引用已覆盖角色`
                );
            return `    ${cssVar(targetKey)}: var(${cssVar(sourceKey)});`;
        });
        blocks.push(`.inkstone-appearance-${name} {\n${lines.join('\n')}\n}`);
    }
    blocks.push(
        `/* 应用级层叠顺序，与主题无关；源在 packages/ui/tokens/。 */\n:root {\n${layers.map(([name, value]) => `    ${name}: ${value};`).join('\n')}\n}`
    );
    return `/* ${HEADER} */\n\n${blocks.join('\n\n')}\n`;
}

function nativeValue(token) {
    if (token.type === 'dimension' && PX.test(token.value))
        return Number(PX.exec(token.value)[1]);
    if (token.type === 'number') return Number(token.value);
    return token.value;
}
export function renderJson(themes) {
    const table = {};
    for (const theme of themes) {
        const entry = {
            label: theme.label,
            mode: theme.mode,
            status: theme.status,
        };
        const cssValues = {};
        for (const [key, token] of theme.values) {
            const [group, name] = key.split('/');
            (entry[TOKEN_GROUPS[group].key] ??= {})[camel(name)] =
                nativeValue(token);
            cssValues[cssVar(key)] = token.value;
        }
        // Literal CSS values for surfaces that cannot resolve var(): the
        // isolated file preview, and (trimmed by scripts/build-native-tokens.mjs)
        // Main window colors and SSO/PDF injection.
        entry.cssValues = cssValues;
        table[theme.id] = entry;
    }
    const cssVars = {},
        descriptions = {};
    for (const [key, token] of themes[0].values) {
        const [group, name] = key.split('/');
        (cssVars[TOKEN_GROUPS[group].key] ??= {})[camel(name)] = cssVar(key);
        if (token.description) descriptions[cssVar(key)] = token.description;
    }
    return `${JSON.stringify({ $comment: HEADER, cssVars, descriptions, themes: table }, null, 4)}\n`;
}
const OXFMT_CONFIG = fileURLToPath(
    new URL('../../../.oxfmtrc.json', import.meta.url)
);

/** 以仓库根目录的 .oxfmtrc.json 为准（与 pnpm format 一致）格式化生成物。 */
export async function renderFormattedOutput(file, source) {
    const config = JSON.parse(await readFile(OXFMT_CONFIG, 'utf8'));
    // $schema 与 ignorePatterns 只对 CLI 有意义，不是格式化选项。
    const options = Object.fromEntries(
        Object.entries(config).filter(
            ([key]) => key !== '$schema' && key !== 'ignorePatterns'
        )
    );
    const result = await format(file, source, options);
    if (result.errors.length > 0) {
        throw new Error(
            `[tokens] ${file} 格式化失败：${result.errors[0].message}`
        );
    }
    return result.code;
}

/** 兼容测试与既有调用方：格式化单个生成文件。 */
export function formatted(file, source) {
    return renderFormattedOutput(file, source);
}

async function main() {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const cliOptions = new Map();
    for (let index = 1; index < process.argv.length - 1; index += 1) {
        const flag = process.argv[index];
        if (flag.startsWith('--')) {
            cliOptions.set(flag, process.argv[index + 1]);
            index += 1;
        }
    }
    const readCliOption = flag => cliOptions.get(flag);
    const tokensDir = path.resolve(
        readCliOption('--tokens-dir') ?? path.resolve(here, '../tokens')
    );
    const outDir = path.resolve(
        readCliOption('--out-dir') ??
            path.resolve(here, '../src/theme/generated')
    );
    const checkOnly = process.argv.includes('--check');

    const themes = await loadThemes(tokensDir);
    const outputs = [
        [path.join(outDir, 'tokens.css'), renderCss(themes)],
        [path.join(outDir, 'tokens.generated.json'), renderJson(themes)],
    ];
    const stale = [];
    for (const [file, source] of outputs) {
        const next = await renderFormattedOutput(file, source);
        const current = await readFile(file, 'utf8').catch(() => undefined);
        if (current === next) continue;
        if (checkOnly) {
            stale.push(path.relative(process.cwd(), file));
        } else {
            await mkdir(path.dirname(file), { recursive: true });
            await writeFile(file, next);
        }
    }
    if (stale.length > 0) {
        console.error(
            `token 生成物与 packages/ui/tokens/ 不一致，请运行 pnpm tokens:build：\n  ${stale.join('\n  ')}`
        );
        process.exit(1);
    }
    console.log(
        `${checkOnly ? '已校验' : '已生成'} ${themes.length} 个主题：${themes.map(theme => theme.id).join(', ')}`
    );
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    main().catch(error => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
}
