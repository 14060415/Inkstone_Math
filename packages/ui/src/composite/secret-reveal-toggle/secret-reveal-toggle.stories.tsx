import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Input } from '../../primitives/antd-anchors';
import { SecretRevealToggle } from './secret-reveal-toggle';

const meta = {
    title: '组件/组合组件/SecretRevealToggle',
    tags: ['status-draft'],
    component: SecretRevealToggle,
    args: {
        revealed: false,
        showLabel: '显示 API Key',
        hideLabel: '隐藏 API Key',
        onToggle: fn(),
    },
} satisfies Meta<typeof SecretRevealToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Hidden: Story = { name: '隐藏中' };
export const Revealed: Story = { name: '明文', args: { revealed: true } };
export const InInput: Story = {
    name: '在输入框中',
    render: args => {
        const [revealed, setRevealed] = useState(false);
        return (
            <Input
                type={revealed ? 'text' : 'password'}
                defaultValue="sk-demo-0000"
                suffix={
                    <SecretRevealToggle
                        {...args}
                        revealed={revealed}
                        tooltip
                        onToggle={event => {
                            event.stopPropagation();
                            setRevealed(current => !current);
                        }}
                    />
                }
            />
        );
    },
};
