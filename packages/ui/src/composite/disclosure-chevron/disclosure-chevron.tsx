import React from 'react';
import clsx from 'clsx';
import { ChevronDownIcon, ChevronRightIcon } from '@inkstone/icons';
import styles from './disclosure-chevron.module.css';

export interface DisclosureChevronProps {
    /** 展开状态；展开 / 收起的语义由触发控件的 aria-expanded 表达，这里只画箭头。 */
    readonly open: boolean;
    /** down：收起朝下、展开朝上；right：收起朝右、展开朝下。 */
    readonly direction?: 'down' | 'right';
    readonly size?: number;
    readonly className?: string;
}

/** 折叠区的指示箭头，随展开状态旋转（减弱动效时无过渡）。 */
export function DisclosureChevron({
    open,
    direction = 'down',
    size = 16,
    className,
}: DisclosureChevronProps): React.JSX.Element {
    const Icon = direction === 'down' ? ChevronDownIcon : ChevronRightIcon;
    return (
        <Icon
            size={size}
            aria-hidden="true"
            className={clsx(styles.root, open && styles[direction], className)}
        />
    );
}
