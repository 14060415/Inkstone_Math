import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MaximizeIcon, PanelRightIcon, PlusIcon } from '@inkstone/icons';
import { TitleBarButton } from './title-bar-button';

const meta = {
    title: '组件/组合组件/TitleBarButton',
    tags: ['status-draft'],
    component: TitleBarButton,
    args: { 'aria-label': '新建标签', icon: <PlusIcon size={16} /> },
} satisfies Meta<typeof TitleBarButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Row: Story = {
    name: '一排',
    render: () => (
        <div style={{ display: 'flex', gap: 4 }}>
            <TitleBarButton
                aria-label="新建标签"
                icon={<PlusIcon size={16} />}
            />
            <TitleBarButton
                aria-label="全屏"
                icon={<MaximizeIcon size={16} />}
            />
            <TitleBarButton
                aria-label="面板"
                icon={<PanelRightIcon size={16} />}
            />
        </div>
    ),
};
