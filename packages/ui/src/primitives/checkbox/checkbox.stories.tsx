import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Checkbox',
    tags: ['status-draft'],
    component: Checkbox,
    parameters: {
        design: [
            {
                name: '复选框',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=417-1436',
            },
            {
                name: '复选·带文字',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=1843-3664',
            },
        ],
    },
    args: { children: '复选项' },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Checked: Story = {
    name: '已选中',
    args: { defaultChecked: true },
};
export const Indeterminate: Story = {
    name: '半选',
    args: { indeterminate: true },
};
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true },
};
