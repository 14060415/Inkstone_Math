import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { XIcon } from '@inkstone/icons';
import { Button } from '../antd-anchors';
import { Modal, ModalFooter, ModalHeader } from './modal';

const meta = {
    title: '组件/基础控件/Modal',
    tags: ['status-draft'],
    component: Modal,
    parameters: {
        design: {
            name: 'Overlay',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=1058-3015',
        },
    },
    args: {
        open: true,
        title: '通用弹窗',
        onCancel: fn(),
        children:
            '底部动作放进 ModalFooter（默认 footer=null、居中、关闭即卸载）。',
    },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: '默认' };

export const Wide: Story = {
    name: '宽',
    args: { width: 720 },
};

export const Sectioned: Story = {
    name: '标准三段式',
    args: {
        chrome: 'sectioned',
        width: 440,
        title: '标题',
        children: (
            <>
                <p style={{ margin: 0 }}>删除后无法恢复，确定继续吗？</p>
                <ModalFooter hint="提示文案区域">
                    <Button>取消</Button>
                    <Button variant="primary">确认</Button>
                </ModalFooter>
            </>
        ),
    },
};

export const BareWithHeader: Story = {
    name: '自绘页头',
    args: {
        chrome: 'bare',
        width: 440,
        closable: false,
        titleHidden: true,
        title: '标题',
        children: (
            <>
                <ModalHeader
                    title="标题"
                    actions={
                        <Button
                            variant="ghost"
                            size="sm"
                            aria-label="关闭"
                            icon={<XIcon size={18} aria-hidden="true" />}
                        />
                    }
                />
                <p style={{ margin: 0, padding: '0 24px 20px' }}>
                    bare / panel 外观由内容自绘页头，与标准三段式同一规格。
                </p>
            </>
        ),
    },
};
