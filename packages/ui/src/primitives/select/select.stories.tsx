import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Select } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Select',
    tags: ['status-draft'],
    component: Select,
    parameters: {
        design: {
            name: '下拉选择',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=440-670',
        },
    },
    args: {
        placeholder: '选择',
        style: { width: 200 },
        options: [
            { value: 'a', label: '选项 A' },
            { value: 'b', label: '选项 B' },
            { value: 'c', label: '选项 C', disabled: true },
        ],
    },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Selected: Story = {
    name: '已选择',
    args: { defaultValue: 'a' },
};
export const Multiple: Story = {
    name: '多选',
    args: { mode: 'multiple', defaultValue: ['a', 'b'] },
};
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true },
};
