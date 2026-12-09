import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent, within } from 'storybook/test';
import { SettingsIcon, TrashIcon } from '@inkstone/icons';
import { Button } from '../antd-anchors';
import { Dropdown, MENU_ICON_SIZE } from './dropdown';

const meta = {
    title: '组件/基础控件/Dropdown',
    tags: ['status-draft'],
    component: Dropdown,
    parameters: {
        design: [
            {
                name: '常规菜单',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=1493-8057',
            },
            {
                name: '长菜单',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2759-11107',
            },
        ],
    },
    args: {
        menu: {
            items: [
                {
                    key: 'settings',
                    label: '设置',
                    icon: <SettingsIcon size={MENU_ICON_SIZE} />,
                    onClick: fn(),
                },
                { type: 'divider' },
                {
                    key: 'delete',
                    label: '删除',
                    danger: true,
                    icon: <TrashIcon size={MENU_ICON_SIZE} />,
                    onClick: fn(),
                },
            ],
        },
        children: <Button>打开菜单</Button>,
    },
} satisfies Meta<typeof Dropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 默认点击触发、关闭即卸载、宽度随内容、图标 16px。 */
export const Closed: Story = { name: '收起' };

export const Open: Story = {
    name: '展开',
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button'));
    },
};

export const Hover: Story = {
    name: '悬停',
    args: { trigger: ['hover'] },
};
