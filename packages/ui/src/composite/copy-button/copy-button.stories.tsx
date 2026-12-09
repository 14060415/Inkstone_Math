import type { Meta, StoryObj } from '@storybook/react-vite';
import { CopyButton } from './copy-button';

const meta = {
    title: '组件/组合组件/CopyButton',
    tags: ['status-draft'],
    component: CopyButton,
    args: {
        label: '复制',
        succeededLabel: '已复制',
        failedLabel: '复制失败',
        variant: 'ghost',
        size: 'sm',
        onCopy: () => Promise.resolve(),
    },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const WithLabel: Story = {
    name: '带文字',
    args: { display: 'label', label: '复制全部', variant: 'secondary' },
};
export const Failing: Story = {
    name: '失败',
    args: { onCopy: () => Promise.reject(new Error('denied')) },
};
