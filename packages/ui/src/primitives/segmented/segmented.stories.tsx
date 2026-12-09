import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Segmented } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Segmented',
    tags: ['status-draft'],
    component: Segmented,
    parameters: {
        design: [
            {
                name: '标签页 Tabs / 胶囊元件',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=477-2560',
            },
            {
                name: '标签页 TabBar / 胶囊',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=477-2624',
            },
        ],
    },
    args: { options: ['任务', '文件', '设置'] },
} satisfies Meta<typeof Segmented>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true },
};
