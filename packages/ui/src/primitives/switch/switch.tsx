/**
 * 开关：Base UI Switch 的轨道/把手换成主题 token 自绘，形态参照 shadcn/ui 的 Switch。
 *
 * 不用 antd Switch 的原因：antd 的把手底色写死成 `colorWhite`（Switch.handleBg），
 * 选中态轨道取 `colorPrimary`（本仓是墨色）。暗色主题下墨色是浅色，白把手贴在轨道上
 * 只剩 1.25:1 对比，看着像和轨道连在一起。这里轨道与把手改取通用角色 `--primary` / `--border`
 * 与 `--primary-foreground`（值在 token 源按明暗分别定义），
 * 两个主题都保持轨道与把手分属不同色系。
 *
 * `nativeButton` + `render={<button type="button" />}`：保持原生 button 语义与 `disabled`
 * DOM 属性（迁移前的 antd Switch 也是 `<button>`，宿主测试按 `role="switch"` 定位并读
 * `disabled`）；`onChange(checked, event)` 沿用 antd 的形状，调用点无需改签名。
 */
import React from 'react';
import {
    Switch as BaseSwitch,
    type SwitchRootProps,
} from '@base-ui/react/switch';
import clsx from 'clsx';
import { LoadingIcon } from '../../composite/loading-icon/loading-icon';
import styles from './switch.module.css';

export interface SwitchProps extends Omit<
    SwitchRootProps,
    'render' | 'nativeButton' | 'onCheckedChange' | 'children'
> {
    /** 与 antd Switch 同形：第二个参数是触发这次变更的原生事件。 */
    readonly onChange?: (checked: boolean, event: Event) => void;
    /** 默认 36×20，小号 28×16（比例参照 shadcn 的 Switch；小号沿用迁移前 antd 小号的尺寸）。 */
    readonly size?: 'default' | 'small';
    /** 变更进行中：把手换成加载图标并禁用交互，与 antd loading 一致。 */
    readonly loading?: boolean;
}

/** 开关控件：受控或非受控，`checked` 优先。 */
export function Switch({
    checked,
    defaultChecked,
    onChange,
    disabled = false,
    readOnly = false,
    size = 'default',
    loading = false,
    className,
    ...props
}: SwitchProps): React.JSX.Element {
    return (
        <BaseSwitch.Root
            {...props}
            checked={checked}
            defaultChecked={defaultChecked}
            disabled={disabled || loading}
            readOnly={readOnly}
            nativeButton
            render={<button type="button" />}
            className={clsx(
                styles.root,
                size === 'small' && styles.small,
                className
            )}
            onCheckedChange={(nextChecked, details) => {
                onChange?.(nextChecked, details.event);
            }}
        >
            <BaseSwitch.Thumb className={styles.thumb}>
                {loading ? (
                    <LoadingIcon
                        className={styles.loading}
                        size={size === 'small' ? 8 : 12}
                    />
                ) : null}
            </BaseSwitch.Thumb>
        </BaseSwitch.Root>
    );
}
