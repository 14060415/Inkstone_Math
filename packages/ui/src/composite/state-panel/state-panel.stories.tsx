import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TriangleAlertIcon } from '@inkstone/icons';
import { Button, Spin } from '../../primitives/antd-anchors';
import { StatePanel } from './state-panel';

const meta = {
    title: '组件/组合组件/StatePanel',
    tags: ['status-draft'],
    component: StatePanel,
    args: {
        variant: 'empty',
        title: '暂无内容',
        description: '创建第一个项目后，这里会显示任务与产物。',
    },
} satisfies Meta<typeof StatePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { name: '空' };
export const Loading: Story = {
    name: '加载中',
    args: {
        variant: 'loading',
        icon: <Spin />,
        title: '正在加载…',
        description: undefined,
    },
};
export const Error: Story = {
    name: '错误',
    args: {
        variant: 'error',
        title: '加载失败',
        description: '网络连接中断，请稍后重试。',
        actions: <Button size="sm">重试</Button>,
    },
};
export const EmphasizedError: Story = {
    name: '强调错误',
    args: {
        ...Error.args,
        tone: 'error',
        compact: true,
        icon: <TriangleAlertIcon size={24} aria-hidden="true" />,
    },
};
export const Compact: Story = {
    name: '紧凑',
    args: { compact: true },
};
export const Small: Story = {
    name: '小号',
    args: {
        variant: 'loading',
        bare: true,
        size: 'sm',
        icon: <Spin size="small" />,
        title: '正在刷新',
        description: '文件较大时需要等待几秒。',
    },
};
export const Overlay: Story = {
    name: '遮罩',
    args: {
        variant: 'loading',
        overlay: true,
        icon: <Spin size="small" />,
        title: '正在刷新',
        description: '文件较大时需要等待几秒。',
    },
    decorators: [
        Story => (
            <div style={{ position: 'relative', height: 240 }}>
                <p>被遮住的预览内容</p>
                <Story />
            </div>
        ),
    ],
};
