import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Input',
    tags: ['status-draft'],
    component: Input,
    parameters: {
        design: [
            {
                name: '输入',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=393-1310',
            },
            {
                name: '文本域',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=393-1019',
            },
            {
                name: '输入框带图标',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2250-3551',
            },
        ],
    },
    args: { placeholder: '请输入' },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const WithValue: Story = {
    name: '有值',
    args: { defaultValue: '蛋白质结构分析' },
};
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true },
};
export const Error: Story = {
    name: '错误',
    args: { status: 'error' },
};
export const TextArea: Story = {
    name: '多行文本',
    render: ({ placeholder }) => (
        <Input.TextArea placeholder={placeholder} rows={3} maxLength={200} />
    ),
};
