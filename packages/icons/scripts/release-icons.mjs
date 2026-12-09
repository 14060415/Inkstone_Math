#!/usr/bin/env node
/**
 * 图标库定版：`node packages/icons/scripts/release-icons.mjs <patch|minor|major>`
 *
 * - 升 packages/icons/package.json 的 version；
 * - 把 icons.manifest.json 里 addedIn / changedIn 为 "unreleased" 的图标改为新版本；
 * - 把 CHANGELOG.md 的「## 未发布」改名为新版本并在顶部重开空的「## 未发布」。
 * 「未发布」没有条目时拒绝执行。--dir <packages/icons 目录> 仅测试用。
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    UNRELEASED,
    readChangelog,
    writeChangelog,
} from './icons-changelog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const argValue = flag => {
    const index = process.argv.indexOf(flag);
    return index >= 0 ? process.argv[index + 1] : undefined;
};
const dir = path.resolve(argValue('--dir') ?? path.resolve(here, '..'));
const bump = process.argv[2];

function nextVersion(current, kind) {
    const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec(current);
    if (!match) throw new Error(`[icons] 无法解析版本号 "${current}"`);
    const [major, minor, patch] = match.slice(1).map(Number);
    switch (kind) {
        case 'major':
            return `${major + 1}.0.0`;
        case 'minor':
            return `${major}.${minor + 1}.0`;
        case 'patch':
            return `${major}.${minor}.${patch + 1}`;
        default:
            throw new Error(
                '[icons] 用法：release-icons.mjs <patch|minor|major>'
            );
    }
}

async function main() {
    const packageFile = path.join(dir, 'package.json');
    const manifestFile = path.join(dir, 'icons.manifest.json');
    const changelogFile = path.join(dir, 'CHANGELOG.md');
    const pkg = JSON.parse(await readFile(packageFile, 'utf8'));
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
    const changelog = await readChangelog(changelogFile);
    const version = nextVersion(pkg.version, bump);

    const pending = Object.values(manifest.icons).filter(
        icon => icon.addedIn === UNRELEASED || icon.changedIn === UNRELEASED
    );
    if (changelog.unreleased.length === 0 && pending.length === 0) {
        throw new Error('[icons] 「未发布」没有条目，没有可定版的变更');
    }

    for (const icon of Object.values(manifest.icons)) {
        if (icon.addedIn === UNRELEASED) icon.addedIn = version;
        if (icon.changedIn === UNRELEASED) icon.changedIn = version;
    }
    manifest.version = version;
    pkg.version = version;

    await writeFile(packageFile, `${JSON.stringify(pkg, null, 4)}\n`);
    await writeFile(manifestFile, `${JSON.stringify(manifest, null, 4)}\n`);
    await writeChangelog(changelogFile, {
        unreleased: [],
        released: [
            `## ${version}`,
            '',
            ...changelog.unreleased,
            '',
            ...changelog.released,
        ],
    });
    console.log(`[icons] 已定版 ${version}：${pending.length} 个图标变更`);
}

main().catch(error => {
    console.error(error.message);
    process.exit(1);
});
