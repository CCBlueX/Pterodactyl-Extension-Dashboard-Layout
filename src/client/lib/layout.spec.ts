import { expect, test } from 'vitest';
import type { Category } from '../api';
import { categoryOf, groupPage, moveCategory, placeServer, shiftCategory, stepServer } from './layout';

const category = (id: number, servers: string[]): Category => ({ id, name: `Category ${id}`, color: 'grey', icon: 'folder', collapsed: false, servers });
const shape = (categories: Category[]) => categories.map((entry) => [entry.id, entry.servers]);

test('groups a page by the saved order and leaves placed servers of other pages out', () => {
    const grouped = groupPage(['a', 'b', 'c', 'd'], [category(1, ['c', 'x', 'a']), category(2, ['a', 'y']), category(3, [])]);

    expect(grouped.sections.map((section) => [section.category.id, section.servers])).toEqual([
        [1, ['c', 'a']],
        [2, []],
        [3, []],
    ]);
    expect(grouped.other).toEqual(['b', 'd']);
});

test('places a server before another, at the end, or back in the uncategorised group', () => {
    const categories = [category(1, ['a', 'b']), category(2, ['c', 'x', 'd'])];

    expect(shape(placeServer(categories, 'a', { category: 2, before: 'd' }))).toEqual([
        [1, ['b']],
        [2, ['c', 'x', 'a', 'd']],
    ]);
    expect(shape(placeServer(categories, 'e', { category: 1, before: null }))).toEqual([
        [1, ['a', 'b', 'e']],
        [2, ['c', 'x', 'd']],
    ]);
    expect(shape(placeServer(categories, 'c', { category: null, before: null }))).toEqual([
        [1, ['a', 'b']],
        [2, ['x', 'd']],
    ]);
    expect(categoryOf(categories, 'x')).toBe(2);
    expect(categoryOf(categories, 'e')).toBeNull();
});

test('Alt+Arrow steps past visible neighbours and crosses into the next category', () => {
    // x sits between c and d on another page.
    const categories = [category(1, ['a', 'b']), category(2, ['c', 'x', 'd'])];
    const page = ['a', 'b', 'c', 'd', 'e'];
    const step = (uuid: string, direction: -1 | 1) => {
        const target = stepServer(categories, page, uuid, direction);

        return target && shape(placeServer(categories, uuid, target));
    };

    expect(step('a', 1)).toEqual([
        [1, ['b', 'a']],
        [2, ['c', 'x', 'd']],
    ]);
    expect(step('b', 1)).toEqual([
        [1, ['a']],
        [2, ['b', 'c', 'x', 'd']],
    ]);
    expect(step('c', 1)).toEqual([
        [1, ['a', 'b']],
        [2, ['x', 'd', 'c']],
    ]);
    expect(step('d', -1)).toEqual([
        [1, ['a', 'b']],
        [2, ['d', 'c', 'x']],
    ]);
    expect(step('c', -1)).toEqual([
        [1, ['a', 'b', 'c']],
        [2, ['x', 'd']],
    ]);
    expect(step('d', 1)).toEqual([
        [1, ['a', 'b']],
        [2, ['c', 'x']],
    ]);
    expect(step('e', -1)).toEqual([
        [1, ['a', 'b']],
        [2, ['c', 'x', 'd', 'e']],
    ]);
    expect(step('a', -1)).toBeNull();
    expect(step('e', 1)).toBeNull();
});

test('moves and shifts categories', () => {
    const categories = [category(1, []), category(2, []), category(3, [])];

    expect(moveCategory(categories, 3, 1).map((entry) => entry.id)).toEqual([3, 1, 2]);
    expect(moveCategory(categories, 1, null).map((entry) => entry.id)).toEqual([2, 3, 1]);
    expect(shiftCategory(categories, 2, -1)?.map((entry) => entry.id)).toEqual([2, 1, 3]);
    expect(shiftCategory(categories, 3, 1)).toBeNull();
    expect(shiftCategory(categories, 1, -1)).toBeNull();
});
