import React from 'react';
import generated from '../generated/tokens.generated.json';
const scaleCssVars = generated.cssVars;
const tokenDescriptions: Readonly<Record<string, string>> =
    generated.descriptions;
const fontFamilyCssVars = generated.cssVars.fontFamily;
import type { Meta, StoryObj } from '@storybook/react-vite';
import styles from './foundation.stories.module.css';

const meta = {
    title: '基础/字体',
    parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** 字号阶梯。antd 控件直接取这组 token；业务 CSS 的字号尚未全部接入。 */
export const Scale: StoryObj = {
    name: '字号阶梯',
    render: () => (
        <table className={styles.table}>
            <tbody>
                {Object.values(scaleCssVars.fontSize).map(cssVar => (
                    <tr key={cssVar}>
                        <td>
                            <code>{cssVar}</code>
                            <div className={styles.note}>
                                {tokenDescriptions[cssVar]}
                            </div>
                        </td>
                        <td style={{ fontSize: `var(${cssVar})` }}>
                            端砚 Inkstone 蛋白质结构分析 0123456789
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    ),
};

/** 字体族。界面文字继承 `--font-sans`，业务 CSS 只在标题与代码类文字上引用另外两个。 */
export const Families: StoryObj = {
    name: '字体族',
    render: () => (
        <table className={styles.table}>
            <tbody>
                {Object.values(fontFamilyCssVars).map(cssVar => (
                    <tr key={cssVar}>
                        <td>
                            <code>{cssVar}</code>
                            <div className={styles.note}>
                                {tokenDescriptions[cssVar]}
                            </div>
                        </td>
                        <td style={{ fontFamily: `var(${cssVar})` }}>
                            端砚 Inkstone 蛋白质结构分析 0123456789
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    ),
};
