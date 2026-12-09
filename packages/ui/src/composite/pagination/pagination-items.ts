export type PaginationItem = number | 'ellipsis';

/** 整条分页最多 7 格（首尾页码、省略号各占一格），和设计稿「1 2 3 4 5 … 10」一致。 */
const SLOTS = 7;

/**
 * 生成分页条上的页码与省略号序列：总页数不超过 7 页时全部显示；当前页靠近开头或结尾时，
 * 那一侧连续显示 5 页、另一侧用一个省略号；前后都不挨边时，只留当前页和左右各一页，两侧各一个省略号。
 */
export function paginationItems(
    page: number,
    pageCount: number
): readonly PaginationItem[] {
    if (pageCount <= 0) return [];
    if (pageCount <= SLOTS) {
        return Array.from({ length: pageCount }, (_, index) => index + 1);
    }
    const current = Math.min(Math.max(page, 1), pageCount);
    const range = (from: number, to: number): number[] =>
        Array.from({ length: to - from + 1 }, (_, index) => from + index);
    if (current <= 4) return [...range(1, 5), 'ellipsis', pageCount];
    if (current >= pageCount - 3) {
        return [1, 'ellipsis', ...range(pageCount - 4, pageCount)];
    }
    return [
        1,
        'ellipsis',
        current - 1,
        current,
        current + 1,
        'ellipsis',
        pageCount,
    ];
}
