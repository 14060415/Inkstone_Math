import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { CardButton, CardLink } from './card-link';

const card: React.CSSProperties = {
    position: 'relative',
    display: 'grid',
    width: 280,
    gap: 4,
    padding: 12,
    border: '1px solid var(--border)',
    borderRadius: 8,
};

const meta = {
    title: '组件/组合组件/CardLink',
    tags: ['status-draft'],
    component: CardLink,
    args: { onOpen: fn(), children: 'method_comparison.png' },
    render: args => (
        <article style={card}>
            <strong>
                <CardLink {...args} />
            </strong>
            <small style={{ color: 'var(--muted-foreground)' }}>
                PNG · 214 KB
            </small>
        </article>
    ),
} satisfies Meta<typeof CardLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = { name: 'Title only' };
export const Stretched: Story = {
    name: 'Stretched',
    args: { stretched: true },
};

/** 卡片上的动作入口（展开浮层等）：原生按钮，外观同 CardLink。 */
export const Button: Story = {
    name: 'CardButton',
    render: () => (
        <article style={card}>
            <strong>
                <CardButton stretched onClick={fn()}>
                    2 条注释
                </CardButton>
            </strong>
        </article>
    ),
};
