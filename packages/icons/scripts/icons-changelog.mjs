/**
 * packages/icons/CHANGELOG.md 的读写。格式：
 * 顶部固定「## 未发布」，其下按版本倒序排列；每个小节是若干 `- ` 条目。
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

export const UNRELEASED = 'unreleased';
export const UNRELEASED_HEADING = '## 未发布';
const TITLE = '# @inkstone/icons 变更日志';

/** @returns {Promise<{ unreleased: string[]; released: string[] }>} */
export async function readChangelog(file) {
    if (!existsSync(file)) return { unreleased: [], released: [] };
    const text = await readFile(file, 'utf8');
    const start = text.indexOf(UNRELEASED_HEADING);
    if (start < 0) {
        throw new Error(
            `[icons] ${file} 缺少「${UNRELEASED_HEADING}」小节；请补上后重试`
        );
    }
    const afterHeading = text.slice(start + UNRELEASED_HEADING.length);
    const next = afterHeading.search(/^## /mu);
    const body = next < 0 ? afterHeading : afterHeading.slice(0, next);
    const rest = next < 0 ? '' : afterHeading.slice(next);
    return {
        unreleased: body
            .split('\n')
            .map(line => line.trimEnd())
            .filter(line => line.startsWith('- ')),
        // 保留空行：已发布小节原样写回，不改动其排版。
        released: rest ? rest.trimEnd().split('\n') : [],
    };
}

export function renderChangelog({ unreleased, released }) {
    const sections = [
        TITLE,
        '',
        '由 `pnpm icons:build` 维护「未发布」小节，`pnpm icons:release <patch|minor|major>` 定版；不要手工改版本标题。',
        '',
        UNRELEASED_HEADING,
        '',
        ...(unreleased.length ? [...unreleased, ''] : []),
        ...released,
    ];
    return `${sections.join('\n').trimEnd()}\n`;
}

export async function writeChangelog(file, changelog) {
    await writeFile(file, renderChangelog(changelog));
}
