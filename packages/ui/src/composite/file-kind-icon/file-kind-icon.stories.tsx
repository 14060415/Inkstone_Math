import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileKindIcon } from './file-kind-icon';

const meta = {
    title: '组件/组合组件/FileKindIcon',
    tags: ['status-draft'],
    component: FileKindIcon,
    parameters: {
        design: {
            name: '文件类型图标 FileKindIcon',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2659-3938',
        },
    },
    args: { kind: 'file', size: 24 },
} satisfies Meta<typeof FileKindIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const File: Story = {
    name: '普通文件',
    args: { fileName: 'notes.txt' },
};
export const Directory: Story = { name: '文件夹', args: { kind: 'directory' } };
export const Image: Story = { name: '图片', args: { fileName: 'photo.png' } };
export const Pdf: Story = { name: 'PDF', args: { fileName: 'report.pdf' } };
