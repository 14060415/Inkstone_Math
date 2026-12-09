import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { themes } from '../theme';
import generated from '../generated/tokens.generated.json';
// Storybook 专用：原始色板只作设计源，存放在 packages/ui/tokens，不进 ui 包导出。
// oxlint-disable-next-line no-restricted-imports
import rawPalette from '../../../tokens/palette.raw.json';
// 与 Token 调试面板共用同一份颜色分组（.storybook/color-groups.ts）。
// oxlint-disable-next-line no-restricted-imports
import {
    groupColorTokens,
    paletteStepOf,
    roleDescriptionOf,
} from '../../../../../.storybook/color-groups';
import styles from './foundation.stories.module.css';

const palette = generated.themes.light.color;
type PaletteKey = keyof typeof palette;

const BY_THEME_GROUPS = groupColorTokens(
    (Object.entries(generated.cssVars.color) as [PaletteKey, string][]).map(
        ([key, cssVar]) => ({ key, cssVar })
    ),
    row => row.cssVar
);

type RawFamily = {
    readonly name: string;
    readonly steps: ReadonlyArray<{ step: string; value: string }>;
};

const RAW_FAMILIES: readonly RawFamily[] = Object.entries(
    (
        rawPalette as {
            color: Record<string, Record<string, { $value: string }>>;
        }
    ).color
).map(([name, steps]) => ({
    name,
    steps: Object.entries(steps).map(([step, token]) => ({
        step,
        value: token.$value,
    })),
}));

const meta = {
    title: '基础/颜色',
    parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** 原始色板（palette.raw.json）：仅作设计源，不输出 CSS 变量。 */
export const Palette: StoryObj = {
    name: '色板',
    render: () => (
        <div className={styles.boardRoot} aria-label="raw color palette">
            <header className={styles.boardHeader}>
                <h1 className={styles.boardTitle}>原始色板</h1>
                <p className={styles.boardSubtitle}>
                    来自 Figma Primitives，仅作设计源；组件请使用语义 token。
                </p>
            </header>
            {RAW_FAMILIES.map(family => (
                <section key={family.name} className={styles.paletteFamily}>
                    <h2 className={styles.paletteFamilyTitle}>{family.name}</h2>
                    <div className={styles.paletteSteps}>
                        {family.steps.map(({ step, value }) => (
                            <div key={step} className={styles.paletteStep}>
                                <span
                                    className={styles.paletteChip}
                                    style={{ background: value }}
                                    title={`${family.name}/${step} ${value}`}
                                />
                                <span className={styles.paletteStepName}>
                                    {step}
                                </span>
                                <span className={styles.paletteStepValue}>
                                    {value}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    ),
};

/** 按共享分组（见 .storybook/color-groups.ts）对照各主题实际生成值 */
export const ByTheme: StoryObj = {
    name: '按主题',
    render: () => (
        <div className={styles.boardRoot} aria-label="colors by theme">
            <header className={styles.boardHeader}>
                <h1 className={styles.boardTitle}>角色色 · 主题对照</h1>
                <p className={styles.boardSubtitle}>
                    共 {Object.keys(palette).length}{' '}
                    个颜色变量；名称下小字为原始色板阶梯。
                </p>
            </header>
            {BY_THEME_GROUPS.map(group => (
                <section key={group.id} className={styles.boardSection}>
                    <h2 className={styles.boardSectionTitle}>{group.title}</h2>
                    <table className={styles.boardTable}>
                        <thead>
                            <tr>
                                <th>CSS</th>
                                <th>用途</th>
                                {themes.map(theme => (
                                    <th key={theme.id}>{theme.label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {group.items.map(row => {
                                const step = paletteStepOf(row.cssVar);
                                return (
                                    <tr key={row.cssVar}>
                                        <td>
                                            <div
                                                className={
                                                    styles.boardNameStack
                                                }
                                            >
                                                <code
                                                    className={
                                                        styles.boardCssVar
                                                    }
                                                >
                                                    {row.cssVar}
                                                </code>
                                                {step ? (
                                                    <span
                                                        className={
                                                            styles.boardNameMeta
                                                        }
                                                    >
                                                        {step}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </td>
                                        <td className={styles.boardUsage}>
                                            {roleDescriptionOf(row.cssVar) ??
                                                '—'}
                                        </td>
                                        {themes.map(theme => {
                                            const value =
                                                generated.themes[theme.id]
                                                    .color[row.key];
                                            return (
                                                <td key={theme.id}>
                                                    <span
                                                        className={
                                                            styles.boardHex
                                                        }
                                                    >
                                                        <span
                                                            className={
                                                                styles.boardChip
                                                            }
                                                            style={{
                                                                background:
                                                                    value,
                                                            }}
                                                        />
                                                        {value}
                                                    </span>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>
            ))}
        </div>
    ),
};
