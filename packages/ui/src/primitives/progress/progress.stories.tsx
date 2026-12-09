import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Progress',
    tags: ['status-draft'],
    component: Progress,
    parameters: {
        design: {
            name: 'Component / Progress',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=758-1146',
        },
    },
    args: { percent: 42, style: { width: 320 } },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = { name: '线形' };
export const Success: Story = {
    name: '成功',
    args: { percent: 100 },
};
export const Exception: Story = {
    name: '异常',
    args: { status: 'exception' },
};
export const Circle: Story = {
    name: '环形',
    args: { type: 'circle', style: undefined },
};
