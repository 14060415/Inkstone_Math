import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AutoComplete } from '../antd-anchors';

const OPTIONS = [
    { value: 'gpu-lab' },
    { value: 'hpc-login' },
    { value: 'archive-server' },
];

const meta = {
    title: '组件/基础控件/AutoComplete',
    tags: ['status-draft'],
    component: AutoComplete,
    args: {
        placeholder: '输入或选择',
        style: { width: 240 },
        options: OPTIONS,
    },
} satisfies Meta<typeof AutoComplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Open: Story = {
    name: '展开',
    args: { open: true },
};
export const Filled: Story = {
    name: '已填写',
    args: { defaultValue: 'gpu-lab' },
};
export const ErrorStatus: Story = {
    name: '错误',
    args: { status: 'error', defaultValue: 'unknown-host' },
};
