import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { KeyRoundIcon } from '@inkstone/icons';
import { IconTile } from './icon-tile';

const meta = {
    title: '组件/组合组件/IconTile',
    tags: ['status-draft'],
    component: IconTile,
    args: { children: <KeyRoundIcon /> },
} satisfies Meta<typeof IconTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Small: Story = { name: '小', args: { size: 'sm' } };
export const Medium: Story = { name: '中' };
export const Large: Story = { name: '大', args: { size: 'lg' } };
export const Blue: Story = { name: '主色', args: { tone: 'info', size: 'lg' } };
export const Gold: Story = { name: '强调色', args: { tone: 'warning' } };
export const Success: Story = { name: '成功', args: { tone: 'success' } };
export const Danger: Story = { name: '危险', args: { tone: 'error' } };
export const Violet: Story = { name: '紫', args: { tone: 'skill' } };
export const Teal: Story = { name: '青', args: { tone: 'runtime' } };
export const Round: Story = {
    name: '圆形',
    args: { shape: 'round', tone: 'success' },
};
export const Borderless: Story = { name: '无边框', args: { bordered: false } };
