import type { Meta, StoryObj } from '@storybook/react-vite';
import { PillTabs } from './pill-tabs';

const meta = {
    title: '组件/基础控件/PillTabs',
    tags: ['status-draft'],
    component: PillTabs,
    parameters: {
        design: [
            {
                name: '标签页 Tabs / 卡片元件',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2281-5716',
            },
            {
                name: '标签页 TabBar / 卡片',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=3281-8586',
            },
        ],
    },
    args: {
        'aria-label': '示例分类',
        items: [
            { value: 'personal', label: '个人' },
            { value: 'science-report', label: 'science-report' },
            { value: 'shushu', label: 'shushu' },
            { value: 'system', label: '系统' },
            { value: 'kun', label: 'Kun', disabled: true },
            { value: 'recommend', label: '推荐' },
        ],
    },
} satisfies Meta<typeof PillTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 方向键即切换，禁用项被跳过。 */
export const Default: Story = { name: '默认' };
export const SecondActive: Story = {
    name: '指定初始选中',
    args: { defaultValue: 'system' },
};

export const WithCount: Story = {
    name: '带数字',
    args: {
        items: [
            { value: 'personal', label: '个人', count: 11 },
            { value: 'science-report', label: 'science-report', count: 3 },
            { value: 'system', label: '系统', count: 0 },
            { value: 'recommend', label: '推荐', count: 99 },
        ],
    },
};
