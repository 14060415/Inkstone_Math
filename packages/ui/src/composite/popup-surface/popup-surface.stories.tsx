import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { PopupSurface } from './popup-surface';

const meta = {
    title: '组件/组合组件/PopupSurface',
    tags: ['status-draft'],
    component: PopupSurface,
    args: {
        style: { width: 220 },
        children: <div style={{ padding: 8 }}>正在加载模型列表…</div>,
    },
} satisfies Meta<typeof PopupSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
