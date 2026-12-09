import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Spin } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Spin',
    tags: ['status-draft'],
    component: Spin,
    parameters: {
        design: {
            name: '加载指示器',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=553-2389',
        },
    },
} satisfies Meta<typeof Spin>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Small: Story = {
    name: '小号',
    args: { size: 'small' },
};
export const WithTip: Story = {
    name: '带提示',
    args: { tip: '加载中…' },
    render: args => (
        <Spin {...args}>
            <div style={{ width: 320, height: 120 }} />
        </Spin>
    ),
};
