import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Skeleton',
    tags: ['status-draft'],
    component: Skeleton,
    parameters: {
        design: {
            name: '骨架占位 SkeletonElement',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2702-5008',
        },
    },
    args: { active: true },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Elements: Story = {
    name: '元素',
    render: args => (
        <div style={{ display: 'grid', gap: 12, width: 320 }}>
            <Skeleton.Input active={args.active} block />
            <Skeleton.Node active={args.active} />
        </div>
    ),
};
