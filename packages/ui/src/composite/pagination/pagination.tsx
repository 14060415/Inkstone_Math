import React from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@inkstone/icons';
import clsx from 'clsx';
import { paginationItems } from './pagination-items';
import styles from './pagination.module.css';

export type PaginationSize = 'large' | 'medium' | 'small';

export interface PaginationProps {
    /** 当前页，从 1 开始。 */
    readonly page: number;
    /** 总页数；小于等于 1 时不渲染。 */
    readonly pageCount: number;
    readonly onPageChange: (page: number) => void;
    /** 默认 'large'。 */
    readonly size?: PaginationSize;
    /** nav 的读屏名，如「分页」。 */
    readonly 'aria-label': string;
    readonly previousLabel: string;
    readonly nextLabel: string;
    /** 页码按钮的读屏名，如 page => `第 ${page} 页`。 */
    readonly pageLabel: (page: number) => string;
    readonly className?: string;
}

export function Pagination({
    page,
    pageCount,
    onPageChange,
    size = 'large',
    className,
    'aria-label': ariaLabel,
    previousLabel,
    nextLabel,
    pageLabel,
}: PaginationProps): React.JSX.Element | null {
    if (pageCount <= 1) return null;

    const items = paginationItems(page, pageCount);

    return (
        <nav
            aria-label={ariaLabel}
            className={clsx(styles.nav, className)}
            data-size={size}
        >
            <button
                type="button"
                className={styles.arrow}
                disabled={page <= 1}
                aria-label={previousLabel}
                onClick={() => onPageChange(page - 1)}
            >
                <ChevronLeftIcon aria-hidden="true" size={16} />
            </button>
            {items.map((item, index) =>
                item === 'ellipsis' ? (
                    <span
                        key={`ellipsis-${index}`}
                        className={styles.ellipsis}
                        aria-hidden="true"
                    >
                        ...
                    </span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        className={styles.page}
                        aria-label={pageLabel(item)}
                        aria-current={item === page ? 'page' : undefined}
                        onClick={() => onPageChange(item)}
                    >
                        {item}
                    </button>
                )
            )}
            <button
                type="button"
                className={styles.arrow}
                disabled={page >= pageCount}
                aria-label={nextLabel}
                onClick={() => onPageChange(page + 1)}
            >
                <ChevronRightIcon aria-hidden="true" size={16} />
            </button>
        </nav>
    );
}
