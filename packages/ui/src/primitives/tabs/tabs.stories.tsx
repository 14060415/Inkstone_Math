import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tabs } from './tabs';

const meta = {
    title: '组件/基础控件/Tabs',
    tags: ['status-draft'],
    component: Tabs,
    parameters: {
        design: [
            {
                name: '标签页 Tabs / 线性元件',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=470-2450',
            },
            {
                name: '标签页 TabBar / 线性',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2281-5406',
            },
        ],
    },
    args: {
        'aria-label': '示例页签',
        items: [
            { key: '1', label: '概览', children: '概览内容' },
            { key: '2', label: '文件', children: '文件内容' },
            { key: '3', label: '设置', children: '设置内容', disabled: true },
        ],
    },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 方向键即切换（自动激活），禁用项被跳过。 */
export const Default: Story = { name: '默认' };
export const SecondActive: Story = {
    name: '第二项激活',
    args: { defaultActiveKey: '2' },
};
export const Vertical: Story = {
    name: '纵向',
    args: { tabPlacement: 'start' },
};
