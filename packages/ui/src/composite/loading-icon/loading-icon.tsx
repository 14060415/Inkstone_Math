import React from 'react';
import clsx from 'clsx';
import { LoaderCircleIcon, type IconProps } from '@inkstone/icons';
import styles from './loading-icon.module.css';

export type LoadingIconProps = Omit<IconProps, 'ref'>;

/** 旋转的加载图标：纯装饰（aria-hidden），减弱动效时静止。状态文字由相邻元素承担。 */
export function LoadingIcon({
    className,
    ...props
}: LoadingIconProps): React.JSX.Element {
    return (
        <LoaderCircleIcon
            {...props}
            aria-hidden="true"
            className={clsx(styles.root, className)}
        />
    );
}
