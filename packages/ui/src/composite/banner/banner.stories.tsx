import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../../primitives/button/button';
import { Banner } from './banner';

const meta = {
    title: '组件/组合组件/Banner',
    tags: ['status-draft'],
    component: Banner,
    parameters: {
        design: {
            name: 'Banner',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=3214-7564',
        },
    },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

const defaultMessage = '中性的系统/账户级状态提醒信息，覆盖大部分情况';
const warningMessage = '系统/账户级状态警告信息';
const errorMessage = '系统/账户级状态报错信息';

const action = (
    <Button size="xs" variant="primary">
        操作
    </Button>
);

export const Default: Story = {
    name: '默认',
    args: {
        children: defaultMessage,
        action,
        closeLabel: '关闭',
        onClose: () => undefined,
    },
};

export const Warning: Story = {
    name: '警告',
    args: {
        tone: 'warning',
        children: warningMessage,
        action,
        closeLabel: '关闭',
        onClose: () => undefined,
    },
};

export const Error: Story = {
    name: '报错',
    args: {
        tone: 'error',
        children: errorMessage,
        action,
        closeLabel: '关闭',
        onClose: () => undefined,
    },
};

export const WithoutAction: Story = {
    name: '不带操作',
    args: {
        children: defaultMessage,
        closeLabel: '关闭',
        onClose: () => undefined,
    },
};

export const NotClosable: Story = {
    name: '不可关闭',
    args: {
        children: defaultMessage,
        action,
    },
};
