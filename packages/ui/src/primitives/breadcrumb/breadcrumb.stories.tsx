import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumb } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Breadcrumb',
    tags: ['status-draft'],
    component: Breadcrumb,
    parameters: {
        design: {
            name: 'breadcrumb',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=733-1240',
        },
    },
    args: {
        items: [
            { title: '项目' },
            { title: '蛋白质结构分析' },
            { title: '设置' },
        ],
    },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
