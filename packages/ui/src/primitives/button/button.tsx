import React, { forwardRef, isValidElement } from 'react';
import {
    Button as AntdButton,
    type ButtonProps as AntdButtonProps,
} from 'antd';
import clsx from 'clsx';
import styles from './button.module.css';

/** 变体到 antd 渲染类型的映射；外观全部由 button.module.css 决定，antd 只提供行为与结构。 */
const variants = {
    primary: 'primary',
    secondary: 'default',
    soft: 'default',
    ghost: 'text',
    'muted-ghost': 'text',
    link: 'link',
} as const;

export type ButtonVariant = keyof typeof variants;

/** CSS Modules 按 camelCaseOnly 导出类名，连字符变体（muted-ghost）不能用变体名直接取。 */
const variantClassNames: Record<ButtonVariant, string | undefined> = {
    primary: styles.primary,
    secondary: styles.secondary,
    soft: styles.soft,
    ghost: styles.ghost,
    'muted-ghost': styles.mutedGhost,
    link: styles.link,
};
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

/** 按钮内图标的默认尺寸，调用方在 icon 上显式传 size 时优先。 */
const DEFAULT_ICON_SIZE = 16;

/**
 * IconProvider 的全站图标默认是 18px（--dimension-icon-md），按钮内要更小的一档；
 * lucide 图标没有自带的尺寸样式规则，clone 出的 size 属性直接决定 svg 宽高。
 */
function withDefaultIconSize(
    icon: AntdButtonProps['icon']
): AntdButtonProps['icon'] {
    if (!isValidElement(icon)) return icon;
    const element = icon as React.ReactElement<{
        readonly size?: number | string;
    }>;
    return element.props.size === undefined
        ? React.cloneElement(element, { size: DEFAULT_ICON_SIZE })
        : icon;
}
export interface ButtonProps extends Omit<
    AntdButtonProps,
    'type' | 'size' | 'variant' | 'color' | 'shape'
> {
    readonly variant?: ButtonVariant;
    readonly size?: ButtonSize;
    readonly shape?: 'default' | 'circle' | 'round';
    /** 常驻按下态（切换按钮、已选中的操作）；展开中的弹层触发器（aria-haspopup + aria-expanded）自动获得同一外观。 */
    readonly active?: boolean;
    /** 动作结果的瞬时反馈色（复制成功、需要注意）。 */
    readonly feedback?: 'success' | 'warning';
}

/**
 * 基础与变体规则保持单类权重、尺寸经组件内变量（--button-height 等）选择，
 * 调用方的 className 可以直接覆盖布局、定位和静息态颜色；悬停、禁用、焦点等状态由这里统一。
 */
export const Button = forwardRef<
    HTMLButtonElement | HTMLAnchorElement,
    ButtonProps
>(function Button(
    {
        variant = 'secondary',
        size = 'md',
        shape,
        active,
        feedback,
        danger,
        className,
        ...props
    },
    ref
) {
    return (
        <AntdButton
            {...props}
            ref={ref}
            icon={withDefaultIconSize(props.icon)}
            type={variants[variant]}
            // antd 默认在两个汉字之间插空格（「取 消」），会改变可访问名称。
            autoInsertSpace={false}
            className={clsx(styles.root, variantClassNames[variant], className)}
            data-size={size}
            data-shape={shape === 'default' ? undefined : shape}
            data-icon-only={
                (props.icon != null && props.children == null) || undefined
            }
            data-active={active || undefined}
            data-danger={danger || undefined}
            data-feedback={feedback}
        />
    );
});
