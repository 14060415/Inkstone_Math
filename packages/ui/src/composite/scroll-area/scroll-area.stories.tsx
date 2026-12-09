import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
    ScrollArea,
    ScrollAreaContent,
    ScrollAreaRoot,
    ScrollAreaViewport,
} from './scroll-area';

const FRAME_STYLE = {
    height: 160,
    width: 320,
    border: '1px solid var(--border)',
} as const;

const lines = Array.from({ length: 30 }, (_, index) => (
    <p key={index} style={{ padding: '4px 8px' }}>
        第 {index + 1} 行
    </p>
));

const items = Array.from({ length: 30 }, (_, index) => (
    <li key={index} style={{ padding: '4px 8px' }}>
        第 {index + 1} 项
    </li>
));

const meta = {
    title: '组件/组合组件/ScrollArea',
    tags: ['status-draft'],
    component: ScrollArea,
    parameters: {
        design: {
            name: '滚动条',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=993-1564',
        },
    },
    args: {
        style: FRAME_STYLE,
        children: lines,
    },
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * 悬浮滚动条（Base UI ScrollArea）：悬停或滚动时显示，不占内容宽度；显示时轨道可点击跳转、
 * thumb 可拖。外框接 `className` / `style`，视口接 `ref` 与无障碍属性，内容元素按 `as` 渲染。
 */
export const Div: Story = { name: '普通容器' };
export const AlwaysThumb: Story = {
    name: '常显 thumb',
    args: { thumb: 'always' },
};
export const Horizontal: Story = {
    name: '横向滚动',
    args: {
        style: { width: 320, border: '1px solid var(--border)' },
        orientation: 'horizontal',
        as: 'pre',
        children: '一行很长、不会折行的代码 '.repeat(20),
    },
};
export const AsList: Story = {
    name: '列表形式',
    args: { as: 'ol', children: items },
};
/** 属性要落到不同层时（如内容元素上的 contentEditable、外框上的 data-*）用三件套组合。 */
export const Parts: Story = {
    name: '分层组合',
    render: () => (
        <ScrollAreaRoot style={FRAME_STYLE} orientation="vertical">
            <ScrollAreaViewport role="region" aria-label="分层组合示例">
                <ScrollAreaContent as="ol">{items}</ScrollAreaContent>
            </ScrollAreaViewport>
        </ScrollAreaRoot>
    ),
};

/** 有溢出的一侧渐隐，滚到头后该侧恢复清晰。 */
export const Fade: Story = { name: '边缘渐隐', args: { fade: true } };

/**
 * 视口进 Tab 顺序只为键盘滚动，聚焦时不能给整块内容区画外框。
 * 回归：按快捷键（含 Tab）聚焦对话滚动区时，内容区外侧出现了一圈蓝色边框。
 */
export const KeyboardFocus: Story = {
    name: '键盘焦点无外框',
    render: () => (
        <ScrollAreaRoot style={FRAME_STYLE} orientation="vertical">
            <ScrollAreaViewport
                role="region"
                aria-label="键盘焦点示例"
                tabIndex={0}
            >
                <ScrollAreaContent>{lines}</ScrollAreaContent>
            </ScrollAreaViewport>
        </ScrollAreaRoot>
    ),
    play: async ({ canvasElement }) => {
        const region = within(canvasElement).getByRole('region');
        await userEvent.tab();
        expect(document.activeElement).toBe(region);
        expect(getComputedStyle(region).outlineStyle).toBe('none');
    },
};
