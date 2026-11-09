import { expect, test } from 'vitest';
import type { NavItem } from '@pterodactyl/sdk/theme';
import { arrangeNav, navItemKey, orderItems } from './tabs';

const item = (id: string, extensionId?: string) => ({ id, label: id, extensionId }) as unknown as NavItem;
const keys = (items: NavItem[]) => items.map(navItemKey);

test('saved keys take the places saved items had and unknown items keep theirs', () => {
    const items = ['index', 'files', 'databases', 'backups'].map((id) => item(id));
    const withTickets = [...items.slice(0, 2), item('main', 'tickets'), ...items.slice(2)];

    expect(orderItems(['a', 'b', 'c', 'd'], (key) => key, ['d', 'b', 'a', 'c'])).toEqual(['d', 'b', 'a', 'c']);
    expect(keys(orderItems(items, navItemKey, [':backups', ':index']))).toEqual([':backups', ':files', ':databases', ':index']);
    expect(keys(orderItems(withTickets, navItemKey, [':backups', ':databases', ':files', ':index']))).toEqual([':backups', ':databases', 'tickets:main', ':files', ':index']);
    expect(keys(orderItems(items, navItemKey, ['gone:screen']))).toEqual(keys(items));
});

test('hidden items leave the navigation, except the console', () => {
    const items = ['index', 'files', 'databases'].map((id) => item(id));

    expect(keys(arrangeNav(items, { order: [':files'], hidden: [':databases', ':index'] }))).toEqual([':index', ':files']);
});
