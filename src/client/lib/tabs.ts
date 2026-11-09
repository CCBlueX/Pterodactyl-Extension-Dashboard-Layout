import type { NavItem } from '@pterodactyl/sdk/theme';
import type { TabPreferences } from '../api';

/** The panel's key for a navigation item, unique within one navigation. */
export const navItemKey = (item: Pick<NavItem, 'id' | 'extensionId'>): string => `${item.extensionId ?? ''}:${item.id}`;

/** The console, which stays visible whatever the user hides. */
export const CONSOLE = ':index';

/**
 * The items in the saved order: saved keys fill the places saved items had by default, in their saved
 * order, and every item the order does not know (a new extension screen) keeps its default place.
 */
export function orderItems<T>(items: readonly T[], keyOf: (item: T) => string, order: readonly string[]): T[] {
    const rank = new Map(order.map((key, index) => [key, index]));
    const saved = items.filter((item) => rank.has(keyOf(item))).sort((a, b) => rank.get(keyOf(a))! - rank.get(keyOf(b))!);
    let next = 0;

    return items.map((item) => (rank.has(keyOf(item)) ? saved[next++] : item));
}

/** The navigation as the user arranged it: in their order, without the items they hid. */
export function arrangeNav(items: readonly NavItem[], { order, hidden }: TabPreferences): NavItem[] {
    const hide = new Set(hidden.filter((key) => key !== CONSOLE));

    return orderItems(items, navItemKey, order).filter((item) => !hide.has(navItemKey(item)));
}

/** Moves an entry of a list to another index. */
export function move<T>(list: readonly T[], from: number, to: number): T[] {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));

    return next;
}
