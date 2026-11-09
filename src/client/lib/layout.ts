import type { Category } from '../api';

export interface Section {
    category: Category;
    /** The category's servers on this page, in their saved order. */
    servers: string[];
}

export interface Grouped {
    sections: Section[];
    /** Servers on this page in no category, in the panel's order. */
    other: string[];
}

/** Where a server goes: a category (null for the uncategorised group), before a server or at the end. */
export interface Target {
    category: number | null;
    before: string | null;
}

/** The servers of one page grouped by the saved layout; placed servers on other pages are left out. */
export function groupPage(page: readonly string[], categories: readonly Category[]): Grouped {
    const onPage = new Set(page);
    const placed = new Set<string>();
    const sections = categories.map((category) => {
        const servers = category.servers.filter((uuid) => onPage.has(uuid) && !placed.has(uuid));
        servers.forEach((uuid) => placed.add(uuid));

        return { category, servers };
    });

    return { sections, other: page.filter((uuid) => !placed.has(uuid)) };
}

/** The category a server is placed in, or null. */
export const categoryOf = (categories: readonly Category[], uuid: string): number | null => categories.find((category) => category.servers.includes(uuid))?.id ?? null;

/** Takes the server out of every category and puts it at the target. */
export function placeServer(categories: readonly Category[], uuid: string, target: Target): Category[] {
    return categories.map((category) => {
        const servers = category.servers.filter((other) => other !== uuid);

        if (category.id !== target.category) {
            return servers.length === category.servers.length ? category : { ...category, servers };
        }

        const at = target.before === null ? -1 : servers.indexOf(target.before);
        servers.splice(at === -1 ? servers.length : at, 0, uuid);

        return { ...category, servers };
    });
}

/** The server that follows `anchor` in a category once `uuid` is taken out, so a target lands right after `anchor`. */
function following(category: Category, uuid: string, anchor: string): string | null {
    const servers = category.servers.filter((other) => other !== uuid);

    return servers[servers.indexOf(anchor) + 1] ?? null;
}

/**
 * Where Alt+Up or Alt+Down sends a server: past its visible neighbour, or across into the neighbouring
 * category (the end of the one above, the start of the one below, the uncategorised group after the last).
 * Null when it cannot move that way. Uncategorised servers keep the panel's order, so they only move up.
 */
export function stepServer(categories: readonly Category[], page: readonly string[], uuid: string, direction: -1 | 1): Target | null {
    const { sections } = groupPage(page, categories);
    const index = sections.findIndex((section) => section.servers.includes(uuid));

    if (index === -1) {
        const last = sections.at(-1);

        return direction === -1 && last ? { category: last.category.id, before: null } : null;
    }

    const { category, servers } = sections[index];
    const position = servers.indexOf(uuid);
    const neighbour = servers[position + direction];

    if (neighbour !== undefined) {
        return { category: category.id, before: direction === -1 ? neighbour : following(category, uuid, neighbour) };
    }

    if (direction === -1) {
        return index > 0 ? { category: sections[index - 1].category.id, before: null } : null;
    }

    const next = sections[index + 1]?.category;

    return next ? { category: next.id, before: next.servers.find((other) => other !== uuid) ?? null } : { category: null, before: null };
}

/** Moves a category before another one, or to the end when `before` is null. */
export function moveCategory(categories: readonly Category[], id: number, before: number | null): Category[] {
    const moving = categories.find((category) => category.id === id);

    if (!moving || id === before) {
        return [...categories];
    }

    const rest = categories.filter((category) => category.id !== id);
    const at = before === null ? -1 : rest.findIndex((category) => category.id === before);
    rest.splice(at === -1 ? rest.length : at, 0, moving);

    return rest;
}

/** Swaps a category with its neighbour above or below; null when it is already first or last. */
export function shiftCategory(categories: readonly Category[], id: number, direction: -1 | 1): Category[] | null {
    const index = categories.findIndex((category) => category.id === id);
    const to = index + direction;

    if (index === -1 || to < 0 || to >= categories.length) {
        return null;
    }

    const next = [...categories];
    [next[index], next[to]] = [next[to], next[index]];

    return next;
}
