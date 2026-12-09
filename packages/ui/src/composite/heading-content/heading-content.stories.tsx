import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { HeadingContent } from './heading-content';

const meta = {
    title: '组件/组合组件/HeadingContent',
    tags: ['status-draft'],
    component: HeadingContent,
    args: { title: <h2>区块标题</h2>, description: '区块说明' },
} satisfies Meta<typeof HeadingContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithDescription: Story = { name: '标题与说明' };
export const TitleOnly: Story = {
    name: '仅标题',
    args: { description: undefined },
};
