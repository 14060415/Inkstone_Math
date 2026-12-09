import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tag } from '../antd-anchors';
import type { Tone } from '../../composite/tones/tones';

const TONES: readonly Tone[] = [
    'neutral',
    'info',
    'warning',
    'success',
    'error',
    'skill',
    'runtime',
];

const meta = {
    title: '组件/基础控件/Tag',
    tags: ['status-draft'],
    component: Tag,
    parameters: {
        design: [
            {
                name: '无色标签',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=444-1343',
            },
            {
                name: '有色标签',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=444-1336',
            },
            {
                name: '状态标签 StatusTag',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2615-4047',
            },
        ],
    },
    args: { children: '标签' },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Blue: Story = {
    name: '蓝色',
    args: { tone: 'info' },
};
export const Closable: Story = {
    name: '可关闭',
    args: { closable: true },
};
export const Tones: Story = {
    name: '色调（浅底）',
    render: args => (
        <>
            {TONES.map(tone => (
                <Tag key={tone} {...args} tone={tone}>
                    {tone}
                </Tag>
            ))}
        </>
    ),
};
export const OutlinedTones: Story = {
    name: '色调（描边）',
    args: { variant: 'outlined' },
    render: Tones.render,
};
