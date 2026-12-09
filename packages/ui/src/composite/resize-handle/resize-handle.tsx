import React from 'react';
import clsx from 'clsx';
import type { ResizeHandleProps } from '../use-resizable-width/use-resizable-width';
import styles from './resize-handle.module.css';

/** 传给 `useResizableWidth` 的 `resizingClassName`：拖拽期间锁定光标、禁止选中文字。 */
export const RESIZE_LOCK_CLASS_NAME = 'inkstone-resizing';

export interface ResizeHandleViewProps extends ResizeHandleProps {
    /** 分隔条必须有可读名称，说明它调整的是哪块面板。 */
    readonly 'aria-label': string;
    readonly 'aria-hidden'?: boolean;
    readonly hidden?: boolean;
    /** 定位（left / right、top 偏移、断点隐藏）由调用方提供。 */
    readonly className?: string;
}

/**
 * `useResizableWidth` 手柄的统一外观：展开 hook 返回的 `handleProps`，补上名称与定位类名。
 * 隐藏时同时移出 Tab 顺序。
 */
export function ResizeHandle({
    className,
    hidden,
    ...handleProps
}: ResizeHandleViewProps): React.JSX.Element {
    return (
        <div
            {...handleProps}
            className={clsx(styles.root, className)}
            hidden={hidden}
            tabIndex={hidden ? -1 : 0}
        />
    );
}
