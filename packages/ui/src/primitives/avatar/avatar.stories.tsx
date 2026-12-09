import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Avatar',
    tags: ['status-draft'],
    component: Avatar,
    parameters: {
        design: {
            name: '头像与标识 Identity',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=481-2707',
        },
    },
    args: { children: '砚' },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = { name: '文本' };
export const Square: Story = {
    name: '方形',
    args: { shape: 'square' },
};
export const Large: Story = {
    name: '大号',
    args: { size: 'lg' },
};
