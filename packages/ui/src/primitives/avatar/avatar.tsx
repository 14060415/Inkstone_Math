import React, { forwardRef } from 'react';
import {
    Avatar as AntdAvatar,
    type AvatarProps as AntdAvatarProps,
} from 'antd';
import clsx from 'clsx';
import generated from '../../theme/generated/tokens.generated.json';
import styles from './avatar.module.css';

const { controlHeight } = generated.themes.light;
const sizes = {
    xs: controlHeight.small,
    sm: controlHeight.medium,
    md: controlHeight.large,
    lg: controlHeight.extralarge,
} as const;

export interface AvatarProps extends Omit<AntdAvatarProps, 'size'> {
    /** 命名档位取控件高度阶梯；头像等内容几何也可以直接给像素值。 */
    readonly size?: keyof typeof sizes | number;
}

/** 无图时的底色与首字排版在 avatar.module.css；调用方 className 可按场景换底色。 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
    { size = 'md', className, ...props },
    ref
) {
    return (
        <AntdAvatar
            {...props}
            ref={ref}
            size={typeof size === 'number' ? size : sizes[size]}
            className={clsx(styles.root, className)}
        />
    );
});
