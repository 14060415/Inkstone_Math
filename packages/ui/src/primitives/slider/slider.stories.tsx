import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Slider } from './slider';

const meta = {
    title: '组件/基础控件/Slider',
    tags: ['status-draft'],
    component: Slider,
    args: { defaultValue: 30, style: { width: 320 } },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Continuous: Story = { name: '连续' };
export const Disabled: Story = { name: '禁用', args: { disabled: true } };
/**
 * 档位滑块（设置 → 系统 → 字体大小）：按序号取值、等距，只能停在刻度上；每档在轨道上一道竖线，
 * 文字挂在轨道下方，没有文字的档位只画竖线。
 */
export const Steps: Story = {
    name: '档位（带刻度）',
    args: {
        min: 0,
        max: 3,
        step: 1,
        defaultValue: 1,
        marks: { 0: '小', 1: '默认', 2: '', 3: '大' },
        tooltip: { open: false },
    },
    render: args => (
        <div style={{ width: 120, padding: '8px 12px' }}>
            <Slider {...args} />
        </div>
    ),
};
