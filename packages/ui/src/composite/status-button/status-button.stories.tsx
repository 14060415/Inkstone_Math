import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import { CheckIcon, CopyIcon, DownloadIcon } from '@inkstone/icons';
import { StatusButton } from './status-button';

const meta = {
    title: '组件/组合组件/StatusButton',
    tags: ['status-draft'],
    component: StatusButton,
    parameters: {
        design: {
            name: 'Status Button',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2759-12304',
        },
    },
    args: {
        label: '复制全部',
        succeededLabel: '已复制',
        failedLabel: '复制失败',
        icon: <CopyIcon size={14} />,
        onAction: () => Promise.resolve(),
    },
} satisfies Meta<typeof StatusButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Label: Story = { name: '带文字' };
export const Failing: Story = {
    name: '失败',
    args: { onAction: () => Promise.reject(new Error('denied')) },
};
export const IconOnly: Story = {
    name: '仅图标',
    args: {
        display: 'icon',
        variant: 'ghost',
        size: 'sm',
        label: '复制',
        succeededIcon: <CheckIcon size={14} />,
        resetAfterMs: 1000,
    },
};
export const Pending: Story = {
    name: '执行中文案',
    args: {
        label: '导出日志',
        pendingLabel: '正在导出…',
        succeededLabel: '已导出',
        icon: <DownloadIcon size={14} />,
        onAction: () =>
            new Promise<void>(resolve => window.setTimeout(resolve, 1500)),
    },
};
