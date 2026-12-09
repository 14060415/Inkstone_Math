import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { EllipsisIcon, KeyRoundIcon, WrenchIcon } from '@inkstone/icons';
import { Button, Segmented } from '../../primitives/antd-anchors';
import { Switch } from '../../primitives/switch/switch';
import { IconTile } from '../icon-tile/icon-tile';
import { ListItem } from './list-item';

const meta = {
    // oxlint-disable-next-line inkstone/no-hardcoded-copy -- Storybook 侧栏路径按命名规范用中文分类
    title: '组件/组合组件/ListItem',
    tags: ['status-draft'],
    component: ListItem,
    parameters: {
        design: {
            name: '卡片列表项 ListItem',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=1116-2016',
        },
    },
    args: {
        icon: (
            <IconTile>
                <WrenchIcon />
            </IconTile>
        ),
        title: 'Literature search',
        description:
            'Search public literature by keyword and return titles, authors and abstracts.',
    },
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
    name: 'Plain',
    args: {
        extra: (
            <>
                <Button
                    variant="ghost"
                    size="sm"
                    icon={<EllipsisIcon size={16} />}
                    aria-label="More actions"
                />
                <Switch size="small" defaultChecked aria-label="Auto call" />
            </>
        ),
    },
};
export const Card: Story = {
    name: 'Card',
    args: {
        variant: 'card',
        icon: (
            <IconTile>
                <KeyRoundIcon />
            </IconTile>
        ),
        title: 'NCBI',
        description: 'Raises the NCBI API rate limit.',
        extra: <Button variant="primary">Configure</Button>,
    },
};
export const WithoutIcon: Story = {
    name: 'Without icon',
    args: {
        variant: 'card',
        icon: undefined,
        title: 'Theme',
        description: 'Use light, dark, or follow the system setting.',
        extra: (
            <Segmented
                aria-label="Theme"
                options={['Light', 'Dark', 'System']}
            />
        ),
    },
};
export const WithBody: Story = {
    name: 'With body',
    args: {
        variant: 'card',
        children: <p>Expanded content below the row, such as an edit form.</p>,
    },
};

/** 图标与首行顶部对齐，说明多行时图标不随文字块居中。 */
export const IconAlignStart: Story = {
    name: '图标顶部对齐',
    args: { iconAlign: 'start' },
};
