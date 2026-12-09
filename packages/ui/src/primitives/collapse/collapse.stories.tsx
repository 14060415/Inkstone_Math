import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Collapse } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Collapse',
    tags: ['status-draft'],
    component: Collapse,
    parameters: {
        design: {
            name: '折叠面板 Collapse',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2729-6082',
        },
    },
    args: {
        style: { width: 480 },
        items: [
            { key: '1', label: '面板一', children: '内容一' },
            { key: '2', label: '面板二', children: '内容二' },
        ],
    },
} satisfies Meta<typeof Collapse>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Expanded: Story = {
    name: '展开',
    args: { defaultActiveKey: ['1'] },
};
export const Ghost: Story = {
    name: '幽灵',
    args: { ghost: true, defaultActiveKey: ['1'] },
};
