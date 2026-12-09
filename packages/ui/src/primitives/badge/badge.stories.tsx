import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge, Tag } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Badge',
    tags: ['status-draft'],
    component: Badge,
    parameters: {
        design: [
            {
                name: '徽标数 Badge',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=450-1701',
            },
            {
                name: '元素带徽标数',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2376-5435',
            },
        ],
    },
    args: { count: 5, children: <Tag>徽标</Tag> },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Count: Story = { name: '计数' };
export const Dot: Story = {
    name: '小红点',
    args: { count: undefined, dot: true },
};
export const Overflow: Story = {
    name: '溢出',
    args: { count: 120 },
};
