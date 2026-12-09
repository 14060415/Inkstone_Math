#!/usr/bin/env node
/**
 * 把 packages/icons/svg/*.svg 与 svg/brand/*.svg 生成为 src/custom/*.ts（createLucideIcon 数据）。
 *
 *   node packages/icons/scripts/build-icons.mjs          生成
 *   node packages/icons/scripts/build-icons.mjs --check  只校验生成物是否与 svg 一致（CI 用）
 *   --svg-dir <dir> --out-dir <dir>                       仅测试用，改写输入输出目录
 *
 * Figma 导出的 svg 会做清洗：去根节点尺寸/颜色、展平 <g>、丢弃 defs/clipPath/id、
 * 去硬编码颜色与子元素 stroke-width。产物遵循 lucide 规范：24×24 画布、线宽由根节点统一控制、
 * 子元素不带 class 或独立线宽。<text> 的文字作为 children 交给 createElement，并保留
 * fill="currentColor"。svg/brand/ 放第三方品牌标识：保留原稿的填充与单独线宽，颜色统一为
 * currentColor，组件名加 Brand 前缀。
 * 遇到 lucide 表达不了的元素（image/use/渐变/style）直接报错，见 README「给设计师的导出规范」。
 *
 * 版本管理：同时维护 icons.manifest.json（每个图标的内容 hash、画布尺寸、加入/变更版本）
 * 与 CHANGELOG.md 的「## 未发布」小节；新增/变更/移除的图标自动登记为 "unreleased"，
 * 由 release-icons.mjs 定版。
 *   --manifest <file> --changelog <file> --version <x>  仅测试用
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'svgson';
import { format as oxfmt } from 'oxfmt';
import {
    UNRELEASED,
    UNRELEASED_HEADING,
    readChangelog,
    writeChangelog,
} from './icons-changelog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const argValue = flag => {
    const index = process.argv.indexOf(flag);
    return index >= 0 ? process.argv[index + 1] : undefined;
};
// --svg-dir / --out-dir 仅供测试指向临时目录，仓库内固定用默认路径。
const svgDir = path.resolve(
    argValue('--svg-dir') ?? path.resolve(here, '../svg')
);
const outDir = path.resolve(
    argValue('--out-dir') ?? path.resolve(here, '../src/custom')
);
const manifestFile = path.resolve(
    argValue('--manifest') ?? path.resolve(here, '../icons.manifest.json')
);
const changelogFile = path.resolve(
    argValue('--changelog') ?? path.resolve(here, '../CHANGELOG.md')
);
const require = createRequire(import.meta.url);
const packageVersion =
    argValue('--version') ?? require('../package.json').version;
const lucideVersion = require('lucide-react/package.json').version;
const README = 'packages/icons/README.md「给设计师的导出规范」';
const checkOnly = process.argv.includes('--check');

const ALLOWED_ELEMENTS = new Set([
    'path',
    'circle',
    'ellipse',
    'line',
    'polyline',
    'polygon',
    'rect',
    'text',
]);
/** 品牌标识目录：允许填充与单独线宽，其余规则与普通图标相同。 */
const BRAND_DIR = 'brand';
const DROPPED_ELEMENTS = new Set([
    'defs',
    'clipPath',
    'title',
    'desc',
    'metadata',
]);
const DROPPED_ATTRS = new Set(['id', 'clip-path', 'fill-rule', 'clip-rule']);
const COLOR_ATTRS = new Set(['stroke', 'fill']);
/** lucide 图标统一 24×24 画布，线宽与尺寸才能与官方图标按同一比例缩放。 */
const CANVAS = 24;

const GENERATED_HEADER = source =>
    `// 由 packages/icons/scripts/build-icons.mjs 从 svg/${source} 生成，请勿手改；改 svg 后运行 pnpm icons:build。`;

const OXFMT_CONFIG = path.resolve(here, '../../../.oxfmtrc.json');

async function format(code) {
    // 以仓库根目录的 .oxfmtrc.json 为准（与 pnpm format 一致），输出目录（测试里是临时目录）不参与解析。
    const options = JSON.parse(await readFile(OXFMT_CONFIG, 'utf8'));
    // $schema 与 ignorePatterns 只对 CLI 有意义，不是格式化选项。
    delete options.$schema;
    delete options.ignorePatterns;
    const { code: formatted, errors } = await oxfmt('icon.ts', code, options);
    if (errors.length > 0) {
        throw new Error(`[icons] 生成代码格式化失败：${errors[0].message}`);
    }
    return formatted;
}

function toPascal(kebab) {
    return kebab
        .split(/[-_]/)
        .filter(Boolean)
        .map(s => s[0].toUpperCase() + s.slice(1))
        .join('');
}

function toCamel(attr) {
    if (attr === 'class') return 'className';
    if (attr.startsWith('data-') || attr.startsWith('aria-')) return attr;
    return attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

function fail(file, message) {
    throw new Error(`[icons] ${file}: ${message}。参见 ${README}`);
}

function mergeTransform(parent, own) {
    return [parent, own].filter(Boolean).join(' ');
}

/** 深度优先展平，返回 [tag, attrs] 列表。 */
function flatten(node, file, brand, inheritedTransform = '') {
    if (node.type !== 'element') return [];
    const { name, attributes = {}, children = [] } = node;
    if (DROPPED_ELEMENTS.has(name)) return [];
    if (name === 'g') {
        const transform = mergeTransform(
            inheritedTransform,
            attributes.transform
        );
        return children.flatMap(c => flatten(c, file, brand, transform));
    }
    if (!ALLOWED_ELEMENTS.has(name)) {
        fail(
            file,
            `不支持元素 <${name}>，lucide 图标只能由 ${[...ALLOWED_ELEMENTS].join('/')} 组成`
        );
    }
    const text = name === 'text' ? textContent(children, file) : undefined;
    if (name !== 'text' && children.length > 0) {
        fail(file, `<${name}> 不能有子节点`);
    }
    // 文字、品牌标识和显式声明 fill="currentColor" 的产品实心图形需要保留自己的填充/描边，
    // 其余普通图标只由根节点描边。
    const keepPaint =
        brand || name === 'text' || attributes.fill === 'currentColor';
    const attrs = {};
    for (const [rawKey, rawValue] of Object.entries(attributes)) {
        if (rawKey === 'class' || rawKey === 'data-keep-stroke-width') {
            fail(
                file,
                `<${name}> 不能带 ${rawKey}，lucide 图标的子元素只描述几何形状`
            );
        }
        if (DROPPED_ATTRS.has(rawKey)) continue;
        if (rawKey === 'style')
            fail(file, '不接受 style 属性，请在 Figma 里改为普通描边');
        if (COLOR_ATTRS.has(rawKey)) {
            if (/url\(/.test(rawValue))
                fail(
                    file,
                    `不支持渐变/pattern 填充（${rawKey}="${rawValue}"）`
                );
            if (keepPaint) {
                attrs[rawKey] = rawValue === 'none' ? 'none' : 'currentColor';
                continue;
            }
            if (rawValue === 'none' || rawValue === 'currentColor') continue;
            if (/url\(/.test(rawValue))
                fail(
                    file,
                    `不支持渐变/pattern 填充（${rawKey}="${rawValue}"）`
                );
            if (rawKey === 'fill')
                fail(
                    file,
                    `子元素带填充色 fill="${rawValue}"：图标应为描边，若确需填充请用 fill="currentColor"`
                );
            continue; // 硬编码 stroke 颜色 → 继承 currentColor
        }
        if (rawKey === 'stroke-width' && !brand) continue;
        if (rawKey === 'transform') continue;
        attrs[toCamel(rawKey)] = rawValue;
    }
    const transform = mergeTransform(inheritedTransform, attributes.transform);
    if (transform) attrs.transform = transform;
    if (text !== undefined) {
        attrs.fill ??= 'currentColor';
        attrs.stroke ??= 'none';
        attrs.children = text;
    }
    return [[name, attrs]];
}

/** <text> 只接受一段纯文字，交给 React 作为 children 渲染。 */
function textContent(children, file) {
    if (children.length !== 1 || children[0].type !== 'text') {
        fail(file, '<text> 只能包含一段纯文字');
    }
    const value = children[0].value.trim();
    if (!value) fail(file, '<text> 不能为空');
    return value;
}

function parseViewBoxSize(root, file) {
    const vb = root.attributes.viewBox;
    if (!vb) fail(file, '根节点缺少 viewBox');
    const [x, y, w, h] = vb
        .trim()
        .split(/[\s,]+/)
        .map(Number);
    if (x !== 0 || y !== 0 || w !== CANVAS || h !== CANVAS) {
        fail(
            file,
            `viewBox 必须是 lucide 的 "0 0 ${CANVAS} ${CANVAS}" 画布，当前 "${vb}"`
        );
    }
    return w;
}

async function generateOne(file) {
    const brand = path.dirname(file) === BRAND_DIR;
    const base = path.basename(file, '.svg');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(base)) {
        fail(file, '文件名必须是 kebab-case，如 approve-for-me.svg');
    }
    const kebab = brand ? `brand-${base}` : base;
    const source = await readFile(path.join(svgDir, file), 'utf8');
    const root = await parse(source);
    if (root.name !== 'svg') fail(file, '根节点不是 <svg>');
    const size = parseViewBoxSize(root, file);
    const nodes = root.children.flatMap(c => flatten(c, file, brand));
    if (nodes.length === 0) fail(file, '没有可用的图形元素');
    const componentName = `${toPascal(kebab)}Icon`;
    const iconName = kebab.startsWith('ink-') ? kebab : `ink-${kebab}`;
    const raw = `${GENERATED_HEADER(file)}
import { createLucideIcon } from 'lucide-react';

export const ${componentName} = createLucideIcon({
    name: '${iconName}',
    size: ${size},
    node: ${JSON.stringify(withKeys(nodes, file))},
});
`;
    const body = await format(raw);
    return {
        kebab,
        componentName,
        outFile: `${kebab}.ts`,
        body,
        manifest: {
            component: componentName,
            kind: brand ? 'brand' : 'custom',
            source: `svg/${file}`,
            size,
            hash: sha256(JSON.stringify({ size, nodes })),
        },
    };
}

/**
 * 与 lucide 官方图标一致，每个 node 带内容哈希 key：Icon 把 node 列表作为数组子节点渲染，
 * 缺 key 会触发 React 的列表 key 警告。key 不计入清单 hash，补 key 不算图标变更。
 */
function withKeys(nodes, file) {
    const seen = new Set();
    return nodes.map(([tag, attrs]) => {
        const key = createHash('sha256')
            .update(JSON.stringify([tag, attrs]))
            .digest('hex')
            .slice(0, 6);
        if (seen.has(key)) fail(file, `存在重复的 <${tag}> 元素`);
        seen.add(key);
        return [tag, { ...attrs, key }];
    });
}

function sha256(text) {
    return `sha256:${createHash('sha256').update(text).digest('hex')}`;
}

async function readManifest() {
    if (!existsSync(manifestFile)) return null;
    return JSON.parse(await readFile(manifestFile, 'utf8'));
}

/**
 * 用上一版清单推导每个图标的 addedIn / changedIn，并返回本次的新增/变更/移除列表。
 * 首次生成（无清单）时把全部图标记为当前包版本，视为基线而不是未发布变更。
 */
function buildManifest(previous, entries) {
    const icons = {};
    const changes = { added: [], changed: [], removed: [] };
    const previousIcons = previous?.icons ?? {};
    for (const { kebab, manifest } of entries) {
        const before = previousIcons[kebab];
        const addedIn =
            before?.addedIn ?? (previous ? UNRELEASED : packageVersion);
        let changedIn = before?.changedIn ?? addedIn;
        if (!before) {
            if (previous) changes.added.push(manifest.component);
        } else if (before.hash !== manifest.hash) {
            changedIn = UNRELEASED;
            if (before.addedIn !== UNRELEASED) {
                changes.changed.push(manifest.component);
            }
        }
        icons[kebab] = { ...manifest, addedIn, changedIn };
    }
    for (const [kebab, before] of Object.entries(previousIcons)) {
        if (!icons[kebab]) {
            changes.removed.push({
                component: before.component,
                unreleased: before.addedIn === UNRELEASED,
            });
        }
    }
    return {
        manifest: {
            version: previous?.version ?? packageVersion,
            lucide: lucideVersion,
            icons,
        },
        changes,
    };
}

function serializeManifest(manifest) {
    return `${JSON.stringify(manifest, null, 4)}\n`;
}

/** 把本次变更登记到「## 未发布」小节；已存在的行不重复，移除未发布的新增行则直接撤销。 */
function applyChangelog(changelog, changes) {
    const lines = [...changelog.unreleased];
    const add = line => {
        if (!lines.includes(line)) lines.push(line);
    };
    for (const name of changes.added) add(`- 新增 \`${name}\``);
    for (const name of changes.changed) add(`- 更新 \`${name}\``);
    for (const { component, unreleased } of changes.removed) {
        const index = lines.indexOf(`- 新增 \`${component}\``);
        if (unreleased && index >= 0) lines.splice(index, 1);
        else add(`- 移除 \`${component}\``);
    }
    return { ...changelog, unreleased: lines };
}

/** --check：所有标记为 unreleased 的图标都必须在「## 未发布」里有记录。 */
function missingChangelogEntries(manifest, changelog) {
    const text = changelog.unreleased.join('\n');
    return Object.values(manifest.icons)
        .filter(
            icon => icon.addedIn === UNRELEASED || icon.changedIn === UNRELEASED
        )
        .map(icon => icon.component)
        .filter(name => !text.includes(`\`${name}\``));
}

async function main() {
    const listSvg = async dir =>
        existsSync(dir)
            ? (await readdir(dir)).filter(f => f.endsWith('.svg')).sort()
            : [];
    const files = [
        ...(await listSvg(svgDir)),
        // 相对路径会写进生成物注释和清单的 source，固定用 / 分隔，Windows 上与 CI 生成的一致。
        ...(await listSvg(path.join(svgDir, BRAND_DIR))).map(f =>
            path.posix.join(BRAND_DIR, f)
        ),
    ];
    if (!existsSync(outDir)) await mkdir(outDir, { recursive: true });
    const generated = [];
    for (const file of files) generated.push(await generateOne(file));
    generated.push({
        outFile: 'index.ts',
        componentName: 'index',
        body: await format(
            `${GENERATED_HEADER('*.svg')}\n${generated
                .map(g => `export { ${g.componentName} } from './${g.kebab}';`)
                .join('\n')}\n`
        ),
    });

    const previousManifest = await readManifest();
    const { manifest, changes } = buildManifest(
        previousManifest,
        generated.filter(g => g.manifest)
    );
    const manifestBody = serializeManifest(manifest);
    generated.push({
        outFile: path.basename(manifestFile),
        componentName: 'manifest',
        body: manifestBody,
        target: manifestFile,
    });

    const stale = [];
    for (const g of generated) {
        const target = g.target ?? path.join(outDir, g.outFile);
        const current = existsSync(target)
            ? await readFile(target, 'utf8')
            : null;
        if (current === g.body) continue;
        if (checkOnly) stale.push(g.outFile);
        else await writeFile(target, g.body);
    }
    const changelog = await readChangelog(changelogFile);
    if (checkOnly) {
        if (stale.length > 0) {
            console.error(
                `[icons] 生成物过期：${stale.join(', ')}。请运行 pnpm icons:build 并提交结果。`
            );
            process.exit(1);
        }
        const missing = missingChangelogEntries(manifest, changelog);
        if (missing.length > 0) {
            console.error(
                `[icons] ${path.relative(process.cwd(), changelogFile)} 的「${UNRELEASED_HEADING}」缺少记录：${missing.join(', ')}。请运行 pnpm icons:build。`
            );
            process.exit(1);
        }
        console.log(
            `[icons] ${Object.keys(manifest.icons).length} 个图标生成物、清单与变更日志一致。`
        );
        return;
    }
    await writeChangelog(changelogFile, applyChangelog(changelog, changes));
    const names = generated.filter(g => g.kebab).map(g => g.componentName);
    const summary = [
        changes.added.length && `新增 ${changes.added.length}`,
        changes.changed.length && `更新 ${changes.changed.length}`,
        changes.removed.length && `移除 ${changes.removed.length}`,
    ].filter(Boolean);
    console.log(
        `[icons] 生成 ${names.length} 个图标：${names.join(', ')}${
            summary.length ? `；本次 ${summary.join('、')}` : ''
        }`
    );
}

main().catch(error => {
    console.error(error.message);
    process.exit(1);
});
