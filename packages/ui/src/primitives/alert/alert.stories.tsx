import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Alert',
    tags: ['status-draft'],
    component: Alert,
    parameters: {
        design: {
            name: 'Alert',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=543-1866',
        },
    },
    args: { showIcon: true, title: '提示信息' },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
    name: '信息',
    args: { type: 'info' },
};
export const Success: Story = {
    name: '成功',
    args: { type: 'success' },
};
export const Warning: Story = {
    name: '警告',
    args: { type: 'warning' },
};
export const Error: Story = {
    name: '错误',
    args: { type: 'error' },
};
export const Closable: Story = {
    name: '可关闭',
    args: { type: 'info', closable: true },
};
export const WithDescription: Story = {
    name: '带描述',
    args: {
        type: 'warning',
        description: '请稍后重试。',
    },
};
