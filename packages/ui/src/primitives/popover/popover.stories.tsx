import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Popover } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Popover',
    tags: ['status-draft'],
    component: Popover,
    parameters: {
        design: {
            name: 'Popover',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=554-6295',
        },
    },
    args: {
        title: '来源',
        children: <Button>悬停查看</Button>,
        content: 'example.com/report · 珠峰研究报告',
    },
    render: args => (
        <Popover {...args}>
            <Button>悬停查看</Button>
        </Popover>
    ),
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Hover: Story = { name: '悬停' };
export const Controlled: Story = {
    name: '受控常开',
    args: { open: true, trigger: [] },
};
