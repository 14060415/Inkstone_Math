import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { EllipsisIcon, PencilIcon, TrashIcon } from '@inkstone/icons';
import { Button } from '../../primitives/antd-anchors';
import { RowMenu } from './row-menu';

const meta = {
    title: '组件/组合组件/RowMenu',
    tags: ['status-draft'],
    component: RowMenu,
    parameters: {
        design: {
            name: '行尾 / 卡尾 菜单',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2759-7149',
        },
    },
    args: {
        placement: 'bottomRight',
        menu: {
            items: [
                { key: 'rename', icon: <PencilIcon />, label: '重命名' },
                {
                    key: 'delete',
                    danger: true,
                    icon: <TrashIcon />,
                    label: '删除',
                },
            ],
        },
        children: (
            <Button
                variant="ghost"
                size="sm"
                aria-label="更多操作"
                icon={<EllipsisIcon size={16} />}
            />
        ),
    },
} satisfies Meta<typeof RowMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
