import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pagination, type PaginationSize } from './pagination';

const meta = {
    title: '组件/组合组件/Pagination',
    tags: ['status-draft'],
    component: Pagination,
    parameters: {
        design: {
            name: '分页器 Pagination',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2638-5357',
        },
    },
    args: {
        page: 1,
        onPageChange: () => {},
        'aria-label': '分页',
        previousLabel: '上一页',
        nextLabel: '下一页',
        pageLabel: (page: number) => `第 ${page} 页`,
        pageCount: 10,
    },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

function PaginationDemo({
    size,
    initialPage = 1,
    pageCount = 10,
}: {
    readonly size?: PaginationSize;
    readonly initialPage?: number;
    readonly pageCount?: number;
}): React.JSX.Element {
    const [page, setPage] = useState(initialPage);
    return (
        <Pagination
            size={size}
            page={page}
            pageCount={pageCount}
            onPageChange={setPage}
            aria-label="分页"
            previousLabel="上一页"
            nextLabel="下一页"
            pageLabel={current => `第 ${current} 页`}
        />
    );
}

export const Large: Story = {
    name: '大',
    args: { page: 1, onPageChange: () => {} },
    render: () => <PaginationDemo size="large" initialPage={1} />,
};

export const Medium: Story = {
    name: '中',
    args: { page: 1, onPageChange: () => {} },
    render: () => <PaginationDemo size="medium" initialPage={1} />,
};

export const Small: Story = {
    name: '小',
    args: { page: 1, onPageChange: () => {} },
    render: () => <PaginationDemo size="small" initialPage={1} />,
};

export const MiddlePage: Story = {
    name: '中间页',
    args: { page: 5, onPageChange: () => {} },
    render: () => <PaginationDemo size="large" initialPage={5} />,
};

export const LastPage: Story = {
    name: '最后一页',
    args: { page: 10, onPageChange: () => {} },
    render: () => <PaginationDemo size="large" initialPage={10} />,
};

export const FewPages: Story = {
    name: '页数少',
    args: { page: 1, onPageChange: () => {}, pageCount: 5 },
    render: () => <PaginationDemo size="large" pageCount={5} initialPage={1} />,
};
