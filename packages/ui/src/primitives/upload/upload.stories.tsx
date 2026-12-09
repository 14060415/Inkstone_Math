import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Upload } from '../antd-anchors';

const meta = {
    title: '组件/基础控件/Upload',
    tags: ['status-draft'],
    component: Upload,
    parameters: {
        design: {
            name: '上传控件 Upload',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2662-3947',
        },
    },
    args: {
        beforeUpload: () => false,
        children: <Button>选择文件</Button>,
    },
} satisfies Meta<typeof Upload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const WithFileList: Story = {
    name: '带文件列表',
    args: {
        defaultFileList: [
            { uid: '1', name: 'input.fasta', status: 'done' },
            { uid: '2', name: 'raw.csv', status: 'error' },
        ],
    },
};
export const Dragger: Story = {
    name: '拖拽上传',
    render: args => (
        <Upload.Dragger {...args} style={{ width: 400 }}>
            拖拽文件到此处
        </Upload.Dragger>
    ),
};
