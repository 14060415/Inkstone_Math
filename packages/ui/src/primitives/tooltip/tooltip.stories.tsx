import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../antd-anchors';
import { Tooltip } from './tooltip';

const meta = {
    title: '组件/基础控件/Tooltip',
    tags: ['status-draft'],
    component: Tooltip,
    parameters: {
        design: {
            name: '文字提示 Tooltip',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2360-4911',
        },
    },
    args: { title: '提示文字', children: <Button>悬停我</Button> },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Top: Story = { name: '顶部' };
export const Bottom: Story = {
    name: '底部',
    args: { placement: 'bottom' },
};
export const AlwaysOpen: Story = {
    name: '始终展开',
    args: { open: true },
};
