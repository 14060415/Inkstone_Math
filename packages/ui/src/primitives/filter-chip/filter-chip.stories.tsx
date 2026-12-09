import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AtomIcon } from '@inkstone/icons';
import { FilterChip } from './filter-chip';

const meta = {
    title: '组件/基础控件/FilterChip',
    tags: ['status-draft'],
    component: FilterChip,
    parameters: {
        design: {
            name: '筛选标签',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=444-1553',
        },
    },
    args: { children: '标签' },
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '常规' };

export const WithIcon: Story = {
    name: '带图标',
    args: {
        icon: <AtomIcon aria-hidden="true" size={14} />,
    },
};

export const Selected: Story = {
    name: '选中',
    args: { selected: true },
};

export const SelectedWithIcon: Story = {
    name: '选中带图标',
    args: {
        selected: true,
        icon: <AtomIcon aria-hidden="true" size={14} />,
    },
};

export const FilterGroup: Story = {
    name: '筛选组',
    args: { children: '全部' },
    render: () => {
        const [selected, setSelected] = useState('all');
        const items = [
            { id: 'all', label: '全部' },
            { id: 'life', label: '生命科学' },
            { id: 'physics', label: '物理' },
        ] as const;
        return (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {items.map(item => (
                    <FilterChip
                        key={item.id}
                        selected={selected === item.id}
                        icon={
                            item.id === 'all' ? (
                                <AtomIcon aria-hidden="true" size={14} />
                            ) : undefined
                        }
                        onClick={() => setSelected(item.id)}
                    >
                        {item.label}
                    </FilterChip>
                ))}
            </div>
        );
    },
};
