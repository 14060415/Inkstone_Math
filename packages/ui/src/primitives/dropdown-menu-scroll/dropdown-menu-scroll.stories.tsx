import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import { Button } from '../antd-anchors';
import { Dropdown } from '../dropdown/dropdown';
import { DropdownMenuScroll } from './dropdown-menu-scroll';
import styles from './dropdown-menu-scroll.stories.module.css';

const items = Array.from({ length: 16 }, (_, index) => ({
    key: `item-${index + 1}`,
    label: `菜单项 ${index + 1}`,
}));

const meta = {
    title: '组件/基础控件/DropdownMenuScroll',
    tags: ['status-draft'],
    component: DropdownMenuScroll,
    args: { menu: null, thumb: 'hover' },
    render: args => (
        <Dropdown
            menu={{ items }}
            autoFocus
            popupRender={menu => (
                <DropdownMenuScroll
                    {...args}
                    menu={menu}
                    className={styles.menu}
                />
            )}
        >
            <Button>打开长菜单</Button>
        </Dropdown>
    ),
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button'));
    },
} satisfies Meta<typeof DropdownMenuScroll>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 菜单超过最大高度后在弹层内滚动，滚动条悬浮不占菜单宽度；打开后方向键仍落在菜单上。 */
export const Hover: Story = { name: '悬停显示' };
export const Always: Story = {
    name: '常显 thumb',
    args: { thumb: 'always' },
};
