import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styles from './scrollbar.stories.module.css';

const meta = {
    title: '基础/滚动条',
    parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

/**
 * `theme/scrollbar.css` 是全局样式：对没有用 `ScrollArea` 的可滚动元素生效，默认显示滑块，悬停容器时加深
 * （`ScrollArea` 自带不占宽度的悬浮滚动条）。它不由任何组件 import，宿主入口（与本 Storybook 的
 * preview）各 import 一次。
 */
export const Scrollbar: StoryObj = {
    name: '滚动条',
    render: () => (
        <div className={styles.row}>
            <div className={styles.box}>
                {Array.from({ length: 40 }, (_, index) => (
                    <p key={index}>纵向滚动 {index + 1}</p>
                ))}
            </div>
            <div className={`${styles.box} ${styles.wide}`}>
                <p className={styles.long}>横向滚动：{'端砚 · '.repeat(60)}</p>
            </div>
        </div>
    ),
};
