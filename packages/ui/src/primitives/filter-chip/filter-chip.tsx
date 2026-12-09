import React, { forwardRef } from 'react';
import clsx from 'clsx';
import styles from './filter-chip.module.css';

export interface FilterChipProps extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'disabled'
> {
    /** 是否选中，写到 aria-pressed。 */
    readonly selected?: boolean;
    /** 文字前的图标，按 14px 显示。 */
    readonly icon?: React.ReactNode;
    readonly children: React.ReactNode;
}

export const FilterChip = forwardRef<HTMLButtonElement, FilterChipProps>(
    function FilterChip(
        { selected = false, icon, className, children, ...props },
        ref
    ) {
        return (
            <button
                {...props}
                ref={ref}
                type="button"
                className={clsx(styles.root, className)}
                aria-pressed={selected}
            >
                {icon ? <span className={styles.icon}>{icon}</span> : null}
                {children}
            </button>
        );
    }
);
