import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { WrenchIcon } from '@inkstone/icons';
import { IconTile } from '../icon-tile/icon-tile';
import { RemoteImage } from './remote-image';

const meta = {
    title: '组件/组合组件/RemoteImage',
    tags: ['status-draft'],
    component: RemoteImage,
    args: { alt: '', fallback: <WrenchIcon /> },
    decorators: [
        Story => (
            <IconTile size="lg">
                <Story />
            </IconTile>
        ),
    ],
} satisfies Meta<typeof RemoteImage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Missing: Story = { name: '无地址' };
export const Broken: Story = {
    name: '加载失败',
    // 无法解码的图片数据，不发起网络请求。
    args: { src: 'data:image/png;base64,AAAA' },
};
