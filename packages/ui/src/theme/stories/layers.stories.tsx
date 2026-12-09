import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { layers } from '../layers';
import styles from './foundation.stories.module.css';

const meta = {
    title: '基础/层级',
    parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/** 应用级 z-index 层叠顺序；业务代码不得手写数字。 */
export const Layers: StoryObj = {
    name: '层级',
    render: () => (
        <table className={styles.table}>
            <thead>
                <tr>
                    <th>layer</th>
                    <th>z-index</th>
                </tr>
            </thead>
            <tbody>
                {Object.entries(layers)
                    .sort((a, b) => a[1] - b[1])
                    .map(([key, value]) => (
                        <tr key={key}>
                            <td>
                                <code>{key}</code>
                            </td>
                            <td>{value}</td>
                        </tr>
                    ))}
            </tbody>
        </table>
    ),
};
