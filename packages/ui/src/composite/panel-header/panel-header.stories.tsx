import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { KeyRoundIcon, XIcon } from '@inkstone/icons';
import { Button } from '../../primitives/antd-anchors';
import { IconTile } from '../icon-tile/icon-tile';
import { PanelHeader } from './panel-header';

const meta = {
    title: '组件/组合组件/PanelHeader',
    tags: ['status-draft'],
    component: PanelHeader,
    parameters: {
        design: {
            name: '二级表头',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2638-5907',
        },
    },
    args: { title: '诊断日志' },
} satisfies Meta<typeof PanelHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Small: Story = {
    name: '二级标题',
    args: { size: 'sm', title: '添加' },
};
export const WithMeta: Story = {
    name: '同行弱信息',
    args: { meta: 'v0.2.5', subtitle: '最近 2000 条运行记录' },
};
export const WithIconAndActions: Story = {
    name: '图标与操作',
    args: {
        icon: (
            <IconTile size="lg" tone="info">
                <KeyRoundIcon />
            </IconTile>
        ),
        title: '需要 API Key',
        subtitle: '填写后本轮任务会继续执行。',
        actions: (
            <Button
                variant="ghost"
                aria-label="关闭"
                icon={<XIcon size={16} />}
            />
        ),
    },
};
export const Large: Story = {
    name: '大标题',
    args: { size: 'lg', titleAs: 'h1', title: '蛋白结构预测', divider: true },
};
