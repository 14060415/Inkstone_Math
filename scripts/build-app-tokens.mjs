import { readFile, writeFile } from 'node:fs/promises';

const sourceUrl = new URL('../design/sage-design-tokens.light-dark.json', import.meta.url);
const outputUrl = new URL('../src/sage-layout-tokens.css', import.meta.url);
const tokens = JSON.parse(await readFile(sourceUrl, 'utf8'));
const sidebar = tokens.light?.Layout?.sidebar;

if (!sidebar) throw new Error('Missing light.Layout.sidebar tokens');

const lines = [
    '/* Generated from design/sage-design-tokens.light-dark.json. Do not edit directly. */',
    ':root {',
];
for (const name of ['small', 'medium']) {
    const token = sidebar[name];
    if (token?.$type !== 'number' || !Number.isFinite(token.$value)) {
        throw new Error(`Invalid Layout.sidebar.${name} token`);
    }
    lines.push(`    --layout-sidebar-${name}: ${token.$value}px;`);
}
lines.push('}', '');
await writeFile(outputUrl, lines.join('\n'), 'utf8');
console.log('Generated src/sage-layout-tokens.css from Layout.sidebar tokens.');
