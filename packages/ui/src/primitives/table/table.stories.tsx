import type { Meta, StoryObj } from '@storybook/react-vite';
import { Table } from './table';

interface Row {
    readonly key: string;
    readonly name: string;
    readonly status: string;
    readonly updatedAt: string;
}

const columns = [
    { title: '名称', dataIndex: 'name' },
    { title: '状态', dataIndex: 'status' },
    { title: '更新时间', dataIndex: 'updatedAt' },
];

const rows: Row[] = [
    {
        key: '1',
        name: '蛋白质结构分析',
        status: '进行中',
        updatedAt: '2026-09-25 09:12',
    },
    {
        key: '2',
        name: '文献综述',
        status: '已完成',
        updatedAt: '2026-09-24 18:40',
    },
    {
        key: '3',
        name: '分子动力学模拟',
        status: '排队中',
        updatedAt: '2026-09-24 08:03',
    },
];

const meta = {
    title: '组件/基础控件/Table',
    tags: ['status-draft'],
    component: Table<Row>,
    parameters: {
        design: [
            {
                name: '表格 Table',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2764-9783',
            },
            {
                name: '表头 Header',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=838-3358',
            },
            {
                name: '表体单元格 / Cell',
                type: 'figma',
                url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=838-3441',
            },
        ],
    },
    args: { size: 'small', pagination: false, columns, dataSource: rows },
} satisfies Meta<typeof Table<Row>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Loading: Story = {
    name: '加载中',
    args: { loading: true },
};
export const Empty: Story = {
    name: '空',
    args: { dataSource: [] },
};
export const Selectable: Story = {
    name: '可选择',
    args: { rowSelection: { defaultSelectedRowKeys: ['1'] } },
};
