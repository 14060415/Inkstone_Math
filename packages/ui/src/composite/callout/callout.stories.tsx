import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Callout } from './callout';

const meta = {
    title: '组件/组合组件/Callout',
    tags: ['status-draft'],
    component: Callout,
    parameters: {
        design: {
            name: 'Callout',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=3124-6180',
        },
    },
    args: { style: { maxWidth: 480 } },
} satisfies Meta<typeof Callout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
    name: '信息',
    args: { tone: 'info', children: '这里是信息类提示' },
};

export const Success: Story = {
    name: '成功',
    args: { tone: 'success', children: '这里是成功类提示' },
};

export const Warning: Story = {
    name: '警示',
    args: { tone: 'warning', children: '这里是警示类提示' },
};

export const Error: Story = {
    name: '错误',
    args: { tone: 'error', children: '这里是错误类提示' },
};

export const WithoutIcon: Story = {
    name: '不带图标',
    args: { tone: 'info', icon: false, children: '这里是信息类提示' },
};

export const WithTitleAndList: Story = {
    name: '带标题和列表',
    args: {
        tone: 'warning',
        title: '审批原因',
        children: (
            <ul>
                <li>会覆盖已有文件</li>
                <li>脚本来自项目仓库，未经审核</li>
            </ul>
        ),
    },
};
