import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { DateTimePicker } from './date-time-picker';

function Harness({ initial }: { readonly initial: string }): React.JSX.Element {
    const [value, setValue] = useState(initial);
    return (
        <div style={{ display: 'grid', gap: 8 }}>
            <DateTimePicker value={value} onChange={setValue} />
            <code>value = {JSON.stringify(value)}</code>
        </div>
    );
}

const meta = {
    title: '组件/基础控件/DateTimePicker',
    tags: ['status-draft'],
    component: DateTimePicker,
    parameters: {
        design: [
            {
                name: '日期选择器/面板',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=3010-8300',
            },
            {
                name: '日期选择器/单值输入',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2860-32495',
            },
            {
                name: '日期选择器/面板输入/具体日期与时间',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2886-5989',
            },
        ],
    },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** 对外只收发 `YYYY-MM-DDTHH:mm` 字符串，空串表示未选择；点选即生效。 */
export const Empty: Story = {
    name: '空',
    render: () => <Harness initial="" />,
};
export const WithValue: Story = {
    name: '有值',
    render: () => <Harness initial="2026-09-25T10:30" />,
};
export const Disabled: Story = {
    name: '禁用',
    args: {
        value: '2026-09-25T10:30',
        onChange: () => undefined,
        disabled: true,
    },
};
