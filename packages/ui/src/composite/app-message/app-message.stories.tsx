import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../../primitives/antd-anchors';
import {
    AppMessageAction,
    useAppMessage,
    type AppMessageType,
} from './app-message';

function AppMessageDemo({
    type,
    content,
}: {
    readonly type: AppMessageType;
    readonly content: string;
}): React.JSX.Element {
    const appMessage = useAppMessage();
    return <Button onClick={() => appMessage[type](content)}>显示提示</Button>;
}

const meta = {
    title: '组件/组合组件/AppMessage',
    tags: ['status-draft'],
    component: AppMessageDemo,
    parameters: {
        design: {
            name: '反馈型全局提示',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=590-1084',
        },
    },
    args: { type: 'success', content: '已保存到项目。' },
} satisfies Meta<typeof AppMessageDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = { name: '成功' };
export const Info: Story = {
    name: '信息',
    args: { type: 'info', content: '正在后台同步文件。' },
};
export const Warning: Story = {
    name: '警告',
    args: { type: 'warning', content: '凭据即将过期，请尽快更新。' },
};
export const Error: Story = {
    name: '错误',
    args: {
        type: 'error',
        content: 'missing.csv 已移动或删除，请重新选择。',
    },
};

export const WithAction: Story = {
    name: '带操作',
    render: function WithAction() {
        const message = useAppMessage();
        return (
            <Button
                onClick={() =>
                    message.success(close => (
                        <>
                            插件已安装。
                            <AppMessageAction onClick={close}>
                                查看目录
                            </AppMessageAction>
                        </>
                    ))
                }
            >
                显示带操作的提示
            </Button>
        );
    },
};

export const SkillImportSuccessWithUseNow: Story = {
    name: '技能导入成功（立即使用）',
    render: function SkillImportSuccessWithUseNow() {
        const message = useAppMessage();
        return (
            <Button
                onClick={() =>
                    message.success(close => (
                        <>
                            技能导入成功，
                            <AppMessageAction onClick={close}>
                                立即使用
                            </AppMessageAction>
                        </>
                    ))
                }
            >
                显示技能导入成功提示
            </Button>
        );
    },
};
