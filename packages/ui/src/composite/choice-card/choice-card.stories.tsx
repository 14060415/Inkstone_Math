import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AtomIcon, DnaIcon, FlaskConicalIcon } from '@inkstone/icons';
import { Radio } from '../../primitives/antd-anchors';
import { ChoiceCard } from './choice-card';

const meta = {
    title: '组件/组合组件/ChoiceCard',
    tags: ['status-draft'],
    component: ChoiceCard,
    parameters: {
        design: {
            name: 'Component 16（选择卡片）',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=3217-6489',
        },
    },
    args: { kind: 'checkbox', children: '生命科学' },
} satisfies Meta<typeof ChoiceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const DOMAINS = [
    { id: 'life', label: '生命科学', icon: <DnaIcon size={28} /> },
    { id: 'chem', label: '化学', icon: <FlaskConicalIcon size={28} /> },
    { id: 'physics', label: '物理', icon: <AtomIcon size={28} /> },
];

export const Checkboxes: Story = {
    name: '多选',
    render: () => {
        const [selected, setSelected] = useState<string[]>(['life']);
        return (
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 140px)',
                    gridAutoRows: 140,
                    gap: 12,
                }}
            >
                {DOMAINS.map(domain => (
                    <ChoiceCard
                        key={domain.id}
                        kind="checkbox"
                        checked={selected.includes(domain.id)}
                        onChange={() =>
                            setSelected(current =>
                                current.includes(domain.id)
                                    ? current.filter(id => id !== domain.id)
                                    : [...current, domain.id]
                            )
                        }
                    >
                        {domain.icon}
                        <span>{domain.label}</span>
                    </ChoiceCard>
                ))}
            </div>
        );
    },
};

export const Radios: Story = {
    name: '单选',
    render: () => (
        <Radio.Group
            defaultValue="life"
            style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 160px)',
                gridAutoRows: 160,
                gap: 12,
            }}
        >
            {DOMAINS.map(domain => (
                <ChoiceCard
                    key={domain.id}
                    kind="radio"
                    value={domain.id}
                    indicator="hidden"
                >
                    {domain.icon}
                    <span>{domain.label}</span>
                </ChoiceCard>
            ))}
        </Radio.Group>
    ),
};

export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true, style: { width: 140, height: 140 } },
};
