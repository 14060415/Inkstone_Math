/**
 * 药丸标签：选中项是圆角浅底，其余项只有文字，没有下划线、边框或滑动指示条，也没有动画。
 * 形态参照 fluid-functionalism 的 tabs-subtle，去掉 framer-motion 的悬停/选中底块位移。
 *
 * 用 Base UI Tabs 提供 `tablist`/`tab` 语义与方向键切换（自动激活、跳过禁用项、Home/End），
 * 只渲染标签列表；面板内容由调用方按 `value` 自行切换，适合做筛选/分类条。
 * 与 antd 包装的 `Tabs` 分开：这里没有面板、关闭按钮、纵向布局等传统页签能力。
 */
import React from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import clsx from 'clsx';
import styles from './pill-tabs.module.css';

export interface PillTabItem<T extends string = string> {
    readonly value: T;
    readonly label: React.ReactNode;
    readonly count?: number;
    readonly disabled?: boolean;
}

export interface PillTabsProps<T extends string = string> {
    readonly items: readonly PillTabItem<T>[];
    /** 受控选中值；与 `defaultValue` 二选一。 */
    readonly value?: T;
    readonly defaultValue?: T;
    /** 回传值只会是 `items` 里的某个 `value`，调用方无需再断言类型。 */
    readonly onValueChange?: (value: T) => void;
    readonly 'aria-label'?: string;
    readonly className?: string;
}

/** 药丸标签条：窄窗口下横向滚动，不换行。 */
export function PillTabs<T extends string = string>({
    items,
    value,
    defaultValue,
    onValueChange,
    className,
    'aria-label': ariaLabel,
}: PillTabsProps<T>): React.JSX.Element {
    return (
        <BaseTabs.Root
            value={value}
            defaultValue={defaultValue ?? items[0]?.value}
            onValueChange={next => {
                const item = items.find(candidate => candidate.value === next);
                if (item) onValueChange?.(item.value);
            }}
        >
            <BaseTabs.List
                aria-label={ariaLabel}
                className={clsx(styles.list, className)}
            >
                {items.map(item => (
                    <BaseTabs.Tab
                        key={item.value}
                        value={item.value}
                        disabled={item.disabled}
                        className={styles.tab}
                    >
                        {/* 只有带数字时才包一层，不带数字的标签 DOM 保持原样。 */}
                        {item.count === undefined ? (
                            item.label
                        ) : (
                            <span className={styles.tabContent}>
                                {item.label}
                                <span className={styles.count}>
                                    {item.count}
                                </span>
                            </span>
                        )}
                    </BaseTabs.Tab>
                ))}
            </BaseTabs.List>
        </BaseTabs.Root>
    );
}
