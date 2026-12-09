import React, { forwardRef } from 'react';
import clsx from 'clsx';
import { IconProvider } from '@inkstone/icons';
import { Button, type ButtonProps } from '../../primitives/button/button';
import styles from './title-bar-button.module.css';

export type TitleBarButtonProps = Omit<
    ButtonProps,
    'variant' | 'size' | 'shape' | 'children'
>;

/**
 * 窗口标题栏 / 面板页头里的图标按钮（侧栏开关、新建标签、全屏、面板开关）：
 * 统一使用与 composer 相同的 ghost 正文色，并退出窗口拖拽，调用方只决定图标、名称和定位。
 */
export const TitleBarButton = forwardRef<
    HTMLButtonElement | HTMLAnchorElement,
    TitleBarButtonProps
>(function TitleBarButton({ className, ...props }, ref) {
    return (
        <IconProvider strokeWidth={1.5}>
            <Button
                {...props}
                ref={ref}
                variant="ghost"
                size="sm"
                className={clsx(styles.root, className)}
            />
        </IconProvider>
    );
});
