import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Empty } from './empty';

const meta = {
    title: '组件/基础控件/Empty',
    tags: ['status-draft'],
    component: Empty,
    parameters: {
        design: {
            name: '空状态',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2937-6756',
        },
    },
    args: { description: '暂无数据' },
} satisfies Meta<typeof Empty>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Simple: Story = {
    name: '简洁',
    args: { image: Empty.PRESENTED_IMAGE_SIMPLE },
};
