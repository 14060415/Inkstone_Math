import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../antd-anchors';
import { SettingsIcon } from '@inkstone/icons';

const meta = {
    title: '组件/基础控件/Button',
    tags: ['status-draft'],
    component: Button,
    parameters: {
        design: [
            {
                name: 'Button / Medium',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=230-227',
            },
            {
                name: 'Button / Large',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=230-284',
            },
            {
                name: 'Button / Small',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=1058-3282',
            },
            {
                name: 'Icon Button',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=230-399',
            },
            {
                name: 'Link Button',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=491-1971',
            },
        ],
    },
    args: { children: '按钮' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Primary: Story = {
    name: '主要',
    args: { variant: 'primary' },
};
export const Danger: Story = {
    name: '危险',
    args: { variant: 'primary', danger: true, children: '删除' },
};
export const Text: Story = {
    name: '文本',
    args: { variant: 'ghost' },
};
export const WithIcon: Story = {
    name: '带图标',
    args: { icon: <SettingsIcon />, children: '设置' },
};
export const Loading: Story = {
    name: '加载中',
    args: { loading: true },
};
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true },
};
