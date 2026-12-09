import React, { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import * as Icons from './index';
import type { IconComponent } from './index';
import manifest from '../icons.manifest.json';
import styles from './gallery.stories.module.css';

type ManifestIcon = (typeof manifest.icons)[keyof typeof manifest.icons];

const meta = {
    title: '基础/图标',
    tags: ['!autodocs'],
    parameters: { layout: 'padded' },
    argTypes: {
        size: { control: { type: 'range', min: 12, max: 48, step: 1 } },
        strokeWidth: { control: { type: 'range', min: 1, max: 3, step: 0.1 } },
        query: { control: 'text' },
    },
    args: { size: 24, strokeWidth: 1.8, query: '' },
} satisfies Meta<GalleryArgs>;

export default meta;

interface GalleryArgs {
    readonly size: number;
    readonly strokeWidth: number;
    readonly query: string;
}

const iconTable = Icons as unknown as Record<string, IconComponent>;
const ownIcons = new Map(
    Object.values(manifest.icons).map(icon => [icon.component, icon] as const)
);

function isIconExport(name: string): boolean {
    return /^[A-Z][A-Za-z0-9]*Icon$/u.test(name) && name !== 'IconProvider';
}

const lucideNames = Object.keys(iconTable)
    .filter(name => isIconExport(name) && !ownIcons.has(name))
    .sort();

function versionBadge(icon: ManifestIcon): string {
    if (icon.addedIn === 'unreleased') return '未发布 · 新增';
    if (icon.changedIn === 'unreleased') return `${icon.addedIn} · 未发布变更`;
    return icon.changedIn === icon.addedIn
        ? icon.addedIn
        : `${icon.addedIn} → ${icon.changedIn}`;
}

function Cell({
    name,
    args,
    icon,
}: {
    readonly name: string;
    readonly args: GalleryArgs;
    readonly icon?: ManifestIcon;
}): React.JSX.Element {
    const Component = iconTable[name];
    return (
        <li className={styles.cell} title={name}>
            <span className={styles.preview}>
                <Component size={args.size} strokeWidth={args.strokeWidth} />
            </span>
            <code className={styles.name}>{name}</code>
            {icon ? (
                <small
                    className={styles.badge}
                    data-unreleased={
                        icon.addedIn === 'unreleased' ||
                        icon.changedIn === 'unreleased'
                            ? 'true'
                            : undefined
                    }
                >
                    {icon.kind} · {icon.size}px · {versionBadge(icon)}
                </small>
            ) : null}
        </li>
    );
}

/** 自定义与手写图标，附 icons.manifest.json 里的画布尺寸与加入/变更版本。 */
export const Custom: StoryObj<GalleryArgs> = {
    name: '自定义',
    render: args => (
        <section>
            <p className={styles.meta}>
                @inkstone/icons {manifest.version} · lucide-react{' '}
                {manifest.lucide}
            </p>
            <ul className={styles.grid}>
                {[...ownIcons.entries()]
                    .filter(([name]) =>
                        name.toLowerCase().includes(args.query.toLowerCase())
                    )
                    .map(([name, icon]) => (
                        <Cell key={name} name={name} icon={icon} args={args} />
                    ))}
            </ul>
        </section>
    ),
};

function LucideGallery({
    args,
}: {
    readonly args: GalleryArgs;
}): React.JSX.Element {
    const [limit, setLimit] = useState(240);
    const matched = useMemo(() => {
        const query = args.query.toLowerCase();
        return lucideNames.filter(name => name.toLowerCase().includes(query));
    }, [args.query]);
    return (
        <section>
            <p className={styles.meta}>
                lucide-react {manifest.lucide} · 共 {lucideNames.length}{' '}
                个，匹配 {matched.length} 个
            </p>
            <ul className={styles.grid}>
                {matched.slice(0, limit).map(name => (
                    <Cell key={name} name={name} args={args} />
                ))}
            </ul>
            {matched.length > limit ? (
                <button
                    type="button"
                    className={styles.more}
                    onClick={() => setLimit(current => current + 240)}
                >
                    显示更多（剩余 {matched.length - limit}）
                </button>
            ) : null}
        </section>
    );
}

/** 转发的 lucide 官方图标；用 query 过滤名称。 */
export const Lucide: StoryObj<GalleryArgs> = {
    name: 'Lucide',
    render: args => <LucideGallery args={args} />,
};
