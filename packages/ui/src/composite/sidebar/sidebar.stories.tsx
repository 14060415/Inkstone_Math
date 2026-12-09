import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
    CableIcon,
    EllipsisIcon,
    FolderOpenIcon,
    KeyIcon,
    PencilIcon,
    TrashIcon,
} from '@inkstone/icons';
import { Button } from '../../primitives/antd-anchors';
import { SidebarAppearanceProvider } from '../../theme/ui-providers';
import { LoadingIcon } from '../loading-icon/loading-icon';
import { RowMenu } from '../row-menu/row-menu';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
} from './sidebar';
import sidebarStyles from './sidebar-appearance.module.css';

const meta = {
    title: '组件/组合组件/Sidebar',
    tags: ['status-draft'],
    component: SidebarMenu,
    parameters: {
        design: {
            name: '侧边栏 Sidebar',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2638-6197',
        },
    },
    decorators: [
        Story => (
            <SidebarAppearanceProvider>
                <div
                    className={sidebarStyles.appearance}
                    style={{
                        width: 256,
                        padding: 16,
                        background: 'var(--sidebar)',
                    }}
                >
                    <Story />
                </div>
            </SidebarAppearanceProvider>
        ),
    ],
} satisfies Meta<typeof SidebarMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

const SECTIONS = [
    { id: 'files', label: '文件', icon: <FolderOpenIcon /> },
    { id: 'plugins', label: '插件', icon: <CableIcon /> },
    { id: 'credentials', label: '授权凭证', icon: <KeyIcon /> },
] as const;

function NavigationDemo(): React.JSX.Element {
    const [current, setCurrent] = useState<string>('files');
    return (
        <SidebarGroup>
            <SidebarGroupLabel render={<h2 />}>设置</SidebarGroupLabel>
            <SidebarMenu>
                {SECTIONS.map(section => (
                    <SidebarMenuItem key={section.id}>
                        <SidebarMenuButton
                            isActive={current === section.id}
                            onClick={() => setCurrent(section.id)}
                        >
                            {section.icon}
                            <span>{section.label}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}

export const Navigation: Story = {
    name: '分区导航',
    render: () => <NavigationDemo />,
};

const TASKS = [
    { id: 'a', title: '蛋白质结构比对与稳定性分析', responding: true },
    { id: 'b', title: '整理上周的实验记录', responding: false },
    { id: 'c', title: '单细胞测序数据的聚类结果复核', responding: false },
] as const;

export const WithActions: Story = {
    name: '行尾操作与状态',
    render: () => (
        <SidebarGroup>
            <SidebarGroupLabel>进行中</SidebarGroupLabel>
            <SidebarMenu>
                {TASKS.map((task, index) => (
                    <SidebarMenuItem key={task.id}>
                        <SidebarMenuButton
                            render={<a href={`#${task.id}`} />}
                            isActive={index === 1}
                        >
                            <span>{task.title}</span>
                        </SidebarMenuButton>
                        {task.responding ? (
                            <SidebarMenuBadge role="img" aria-label="回复中">
                                <LoadingIcon />
                            </SidebarMenuBadge>
                        ) : null}
                        <SidebarMenuAction showOnHover>
                            <RowMenu
                                placement="bottomRight"
                                menu={{
                                    items: [
                                        {
                                            key: 'rename',
                                            icon: <PencilIcon />,
                                            label: '重命名',
                                        },
                                        {
                                            key: 'delete',
                                            danger: true,
                                            icon: <TrashIcon />,
                                            label: '删除',
                                        },
                                    ],
                                }}
                            >
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`${task.title} 的更多操作`}
                                    icon={<EllipsisIcon size={15} />}
                                />
                            </RowMenu>
                        </SidebarMenuAction>
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    ),
};
