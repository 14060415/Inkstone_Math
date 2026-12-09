import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Radio } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Radio',
    tags: ['status-draft'],
    component: Radio.Group,
    parameters: {
        design: [
            {
                name: '单选框',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=417-1443',
            },
            {
                name: '单选·带文字',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=453-2211',
            },
        ],
    },
    args: {
        defaultValue: '1',
        options: [
            { value: '1', label: '单选一' },
            { value: '2', label: '单选二' },
        ],
    },
} satisfies Meta<typeof Radio.Group>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Group: Story = { name: '组' };
export const ButtonStyle: Story = {
    name: '按钮样式',
    args: { optionType: 'button' },
};
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true },
};
