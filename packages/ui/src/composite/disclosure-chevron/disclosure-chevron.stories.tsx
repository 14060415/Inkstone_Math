import type { Meta, StoryObj } from '@storybook/react-vite';
import { DisclosureChevron } from './disclosure-chevron';

const meta = {
    title: '组件/组合组件/DisclosureChevron',
    tags: ['status-draft'],
    component: DisclosureChevron,
    args: { open: false },
} satisfies Meta<typeof DisclosureChevron>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { name: '收起' };
export const Open: Story = { name: '展开', args: { open: true } };
export const RightClosed: Story = {
    name: '向右收起',
    args: { direction: 'right' },
};
export const RightOpen: Story = {
    name: '向右展开',
    args: { direction: 'right', open: true },
};
