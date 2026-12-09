import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { ConfirmModal } from './confirm-modal';

const meta = {
    title: '组件/组合组件/ConfirmModal',
    tags: ['status-draft'],
    component: ConfirmModal,
    parameters: {
        design: {
            name: '确认对话框 ConfirmModal',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=592-7154',
        },
    },
    args: {
        title: '保存修改？',
        confirmText: '保存',
        cancelText: '取消',
        children: '修改将立即生效。',
        onConfirm: fn(),
        onClose: fn(),
    },
} satisfies Meta<typeof ConfirmModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Destructive: Story = {
    name: '破坏性操作',
    args: {
        title: '删除该项目？',
        confirmText: '删除',
        destructive: true,
        children: '删除后无法恢复，项目内的文件与任务都会被清除。',
    },
};
export const WithHint: Story = {
    name: '底栏提示',
    args: { hint: '修改会同步到所有设备。' },
};
export const Pending: Story = {
    name: '等待中',
    args: { pending: true },
};
export const WithoutClose: Story = {
    name: '不带关闭',
    args: { showClose: false },
};
export const CancelFirst: Story = {
    name: '默认聚焦取消',
    args: {
        title: '清除这个凭据？',
        confirmText: '清除',
        destructive: true,
        initialFocus: 'cancel',
        children: '清除后需要重新填写才能继续调用对应服务。',
    },
};
export const ConfirmDisabled: Story = {
    name: '确认不可用',
    args: { confirmDisabled: true },
};
export const WithError: Story = {
    name: '失败提示',
    args: { error: '保存失败，请稍后重试。' },
};
