import type { Meta, StoryObj } from '@storybook/react-vite';
import { LoadingIcon } from './loading-icon';

const meta = {
    title: '组件/组合组件/LoadingIcon',
    tags: ['status-draft'],
    component: LoadingIcon,
    parameters: {
        design: {
            name: '加载图标',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=611-1127',
        },
    },
} satisfies Meta<typeof LoadingIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };
export const Small: Story = { name: '小', args: { size: 14 } };
