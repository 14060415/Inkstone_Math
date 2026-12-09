import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Drawer } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Drawer',
    tags: ['status-draft'],
    component: Drawer,
    parameters: {
        design: {
            name: '抽屉 Drawer',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=628-7574',
        },
    },
    args: { open: true, title: '抽屉', children: '抽屉内容' },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Right: Story = { name: '右侧' };
export const Left: Story = {
    name: '左侧',
    args: { placement: 'left' },
};
export const Bottom: Story = {
    name: '底部',
    args: { placement: 'bottom', height: 240 },
};
