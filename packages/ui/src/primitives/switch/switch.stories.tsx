import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from './switch';

const meta = {
    title: '组件/基础控件/Switch',
    tags: ['status-draft'],
    component: Switch,
    parameters: {
        design: {
            name: '开关',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=417-1429',
        },
    },
    args: { 'aria-label': '示例开关' },
    argTypes: {
        size: { control: 'inline-radio', options: ['default', 'small'] },
    },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Checked: Story = {
    name: '已选中',
    args: { defaultChecked: true },
};
export const Small: Story = {
    name: '小号',
    args: { size: 'small', defaultChecked: true },
};
export const Loading: Story = {
    name: '加载中',
    args: { loading: true, defaultChecked: true },
};
export const Disabled: Story = {
    name: '禁用',
    args: { disabled: true, defaultChecked: true },
};
