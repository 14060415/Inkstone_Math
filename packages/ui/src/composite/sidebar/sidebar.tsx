/**
 * 侧栏菜单：分组、分组标题、菜单列表、菜单行，以及行尾操作与状态标记。组件拆分与 API 参照
 * shadcn/ui Sidebar 的菜单部分（SidebarGroup / SidebarGroupLabel / SidebarMenu / SidebarMenuItem /
 * SidebarMenuButton / SidebarMenuAction / SidebarMenuBadge），外观用端砚的侧栏 token。
 * 侧栏外壳、收起与拖拽宽度归各自的布局，这里不提供 Provider。
 *
 * - `SidebarMenuButton` 默认是原生按钮；路由跳转用 `render={<Link … />}` 换成宿主的链接
 *   （Base UI useRender，与 shadcn 的 base 版一致），链接自己的属性写在 render 元素上。
 * - `isActive` 铺当前项底色，并默认标 `aria-current="page"`；只标当前页、不高亮时
 *   不传 isActive，直接写 aria-current。
 * - 行尾操作（`SidebarMenuAction`）与状态标记（`SidebarMenuBadge`）绝对定位在行内右侧；
 *   带行尾操作的行，悬停或焦点落在行内任何位置都高亮整行。
 */
import React, { type ComponentPropsWithRef } from 'react';
import clsx from 'clsx';
import { useRender } from '@base-ui/react/use-render';
import styles from './sidebar.module.css';

export type SidebarGroupProps = ComponentPropsWithRef<'div'>;

export function SidebarGroup({
    className,
    ...props
}: SidebarGroupProps): React.JSX.Element {
    return <div {...props} className={clsx(styles.group, className)} />;
}

/** 分组标题；需要标题语义时用 `render={<h2 />}` 等换掉默认的 div。 */
export type SidebarGroupLabelProps = useRender.ComponentProps<'div'>;

export function SidebarGroupLabel({
    render,
    ref,
    className,
    ...props
}: SidebarGroupLabelProps): React.ReactElement {
    return useRender({
        defaultTagName: 'div',
        render,
        ref,
        props: { ...props, className: clsx(styles.groupLabel, className) },
    });
}

export type SidebarMenuProps = ComponentPropsWithRef<'ul'>;

export function SidebarMenu({
    className,
    ...props
}: SidebarMenuProps): React.JSX.Element {
    return <ul {...props} className={clsx(styles.menu, className)} />;
}

export type SidebarMenuItemProps = ComponentPropsWithRef<'li'>;

export function SidebarMenuItem({
    className,
    ...props
}: SidebarMenuItemProps): React.JSX.Element {
    return <li {...props} className={clsx(styles.menuItem, className)} />;
}

export interface SidebarMenuButtonProps extends useRender.ComponentProps<'button'> {
    /** 当前项：铺 sidebar-accent 底（`data-active`），并默认标 aria-current="page"。 */
    readonly isActive?: boolean;
}

/** 菜单行本身：行首 16px 图标，文字放在最后一个 `<span>` 里，超长单行省略。 */
export function SidebarMenuButton({
    render,
    ref,
    isActive = false,
    className,
    ...props
}: SidebarMenuButtonProps): React.ReactElement {
    return useRender({
        defaultTagName: 'button',
        render,
        ref,
        state: { active: isActive },
        props: {
            // 换成链接时不带按钮的 type。
            ...(render ? {} : { type: 'button' }),
            'aria-current': isActive ? 'page' : undefined,
            ...props,
            className: clsx(styles.menuButton, className),
        },
    });
}

export interface SidebarMenuActionProps extends ComponentPropsWithRef<'div'> {
    /** 只在悬停、焦点落在行内或操作展开（aria-expanded）时显示。 */
    readonly showOnHover?: boolean;
}

/** 行尾操作的定位容器，放「更多」菜单（RowMenu）或图标按钮。 */
export function SidebarMenuAction({
    showOnHover = false,
    className,
    ...props
}: SidebarMenuActionProps): React.JSX.Element {
    return (
        <div
            {...props}
            className={clsx(styles.menuAction, className)}
            data-show-on-hover={showOnHover || undefined}
        />
    );
}

export type SidebarMenuBadgeProps = ComponentPropsWithRef<'span'>;

/** 行内状态标记：不接收指针，点击落到菜单行上。 */
export function SidebarMenuBadge({
    className,
    ...props
}: SidebarMenuBadgeProps): React.JSX.Element {
    return <span {...props} className={clsx(styles.menuBadge, className)} />;
}
