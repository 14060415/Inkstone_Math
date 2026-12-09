import React from 'react';
import generated from '../generated/tokens.generated.json';
const scaleCssVars = generated.cssVars;
const tokenDescriptions: Readonly<Record<string, string>> =
    generated.descriptions;
import type { Meta, StoryObj } from '@storybook/react-vite';
import styles from './foundation.stories.module.css';

const meta = {
    title: '基础/尺寸',
    parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

function Rows({
    vars,
    sample,
}: {
    readonly vars: Readonly<Record<string, string>>;
    readonly sample: (cssVar: string) => React.CSSProperties;
}): React.JSX.Element {
    return (
        <table className={styles.table}>
            <tbody>
                {Object.values(vars).map(cssVar => (
                    <tr key={cssVar}>
                        <td>
                            <code>{cssVar}</code>
                            <div className={styles.note}>
                                {tokenDescriptions[cssVar]}
                            </div>
                        </td>
                        <td>
                            <span
                                className={styles.sample}
                                style={sample(cssVar)}
                            />
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

/** 圆角阶梯。 */
export const Radius: StoryObj = {
    name: '圆角',
    render: () => (
        <Rows
            vars={scaleCssVars.radius}
            sample={cssVar => ({ borderRadius: `var(${cssVar})` })}
        />
    ),
};

/** 控件高度阶梯：按钮、输入框、工具栏按钮都从这里取。 */
export const ControlHeight: StoryObj = {
    name: '控件高度',
    render: () => (
        <Rows
            vars={scaleCssVars.controlHeight}
            sample={cssVar => ({ height: `var(${cssVar})` })}
        />
    ),
};
