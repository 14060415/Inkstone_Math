import { describe, expect, it } from 'vitest';
import { paginationItems } from './pagination-items';

describe('paginationItems', () => {
    it('第 1 页、共 10 页', () => {
        expect(paginationItems(1, 10)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 10]);
    });

    it('第 4 页仍算靠近开头', () => {
        expect(paginationItems(4, 10)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 10]);
    });

    it('前后都不挨边时两侧各一个省略号', () => {
        expect(paginationItems(5, 10)).toEqual([
            1,
            'ellipsis',
            4,
            5,
            6,
            'ellipsis',
            10,
        ]);
    });

    it('第 7 页算靠近结尾', () => {
        expect(paginationItems(7, 10)).toEqual([1, 'ellipsis', 6, 7, 8, 9, 10]);
    });

    it('最后一页、共 10 页', () => {
        expect(paginationItems(10, 10)).toEqual([
            1,
            'ellipsis',
            6,
            7,
            8,
            9,
            10,
        ]);
    });

    it('任何情况都不超过 7 格', () => {
        for (let page = 1; page <= 50; page += 1) {
            expect(paginationItems(page, 50).length).toBeLessThanOrEqual(7);
        }
    });

    it('总页数 ≤ 7 时全部显示', () => {
        expect(paginationItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it('总页数为 1', () => {
        expect(paginationItems(1, 1)).toEqual([1]);
    });
});
