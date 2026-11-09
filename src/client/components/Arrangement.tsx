import { useEffect, useRef, useState, type DragEvent, type HTMLAttributes, type KeyboardEvent } from 'react';
import { Badge, cn } from '@pterodactyl/sdk';
import type { ServerListItem } from '@pterodactyl/sdk/theme';
import type { Category } from '../api';
import { tone } from '../lib/colors';
import { categoryOf, groupPage, moveCategory, placeServer, shiftCategory, stepServer, type Target } from '../lib/layout';
import CategoryHeader, { DropSlot } from './CategoryHeader';
import EditRow from './EditRow';
import ServerRow from './ServerRow';

type Drag = { kind: 'server'; uuid: string } | { kind: 'category'; id: number };
type Drop = { kind: 'server'; uuid: string } | { kind: 'category'; id: number } | { kind: 'other' };

const keyOf = (at: Drag | Drop) => (at.kind === 'server' ? `server:${at.uuid}` : at.kind === 'category' ? `category:${at.id}` : 'other');

function accepts(drag: Drag | null, at: Drop): boolean {
    if (drag?.kind === 'server') {
        return at.kind !== 'server' || at.uuid !== drag.uuid;
    }

    return drag?.kind === 'category' && (at.kind === 'other' || (at.kind === 'category' && at.id !== drag.id));
}

interface Props {
    items: readonly ServerListItem[];
    categories: readonly Category[];
    editing: boolean;
    onArrange: (categories: Category[]) => void;
    onCollapse: (category: Category) => void;
    onEdit: (category: Category) => void;
    onRemove: (category: Category) => void;
}

/** The servers of a page grouped into the user's categories; in edit mode every row and header can be moved. */
export default function Arrangement({ items, categories, editing, onArrange, onCollapse, onEdit, onRemove }: Props) {
    const page = items.map((item) => item.uuid);
    const byUuid = new Map(items.map((item) => [item.uuid, item]));
    const { sections, other } = groupPage(page, categories);
    const [drag, setDrag] = useState<Drag | null>(null);
    const [over, setOver] = useState<string | null>(null);
    const [focus, setFocus] = useState<string | null>(null);
    const nodes = useRef(new Map<string, HTMLDivElement>());

    // A moved row or header can mount anew in another section; keep the keyboard on it.
    useEffect(() => {
        if (focus !== null) {
            nodes.current.get(focus)?.focus();
        }
    }, [categories, focus]);

    const register = (key: string) => (node: HTMLDivElement | null) => void (node ? nodes.current.set(key, node) : nodes.current.delete(key));

    // Dropping a row where it already is changes nothing worth a save.
    const commit = (next: Category[]) => {
        const signature = (list: readonly Category[]) => list.map((category) => `${category.id}:${category.servers.join()}`).join('|');

        if (signature(next) !== signature(categories)) {
            onArrange(next);
        }
    };
    const place = (uuid: string, target: Target) => commit(placeServer(categories, uuid, target));

    const drop = (at: Drop) => {
        if (drag?.kind === 'server') {
            const uuid = drag.uuid;
            place(uuid, at.kind === 'server' ? { category: categoryOf(categories, at.uuid), before: at.uuid } : { category: at.kind === 'category' ? at.id : null, before: null });
        } else if (drag?.kind === 'category') {
            commit(moveCategory(categories, drag.id, at.kind === 'category' ? at.id : null));
        }
    };

    const handle = (start: Drag): HTMLAttributes<HTMLElement> => ({
        draggable: true,
        onDragStart: (event: DragEvent<HTMLElement>) => {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', keyOf(start));
            const node = nodes.current.get(keyOf(start));
            if (node) {
                event.dataTransfer.setDragImage?.(node, 16, 16);
            }
            setDrag(start);
        },
        onDragEnd: () => {
            setDrag(null);
            setOver(null);
        },
    });

    const target = (at: Drop): HTMLAttributes<HTMLElement> => ({
        onDragOver: (event: DragEvent<HTMLElement>) => {
            if (!accepts(drag, at)) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = 'move';
            setOver(keyOf(at));
        },
        onDrop: (event: DragEvent<HTMLElement>) => {
            if (!accepts(drag, at)) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            drop(at);
            setDrag(null);
            setOver(null);
        },
    });

    /** Alt+Up and Alt+Down on the focused row or header itself. */
    const arrowKey = (event: KeyboardEvent<HTMLDivElement>, key: string, move: (direction: -1 | 1) => void) => {
        if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.target !== event.currentTarget) {
            return;
        }
        event.preventDefault();
        setFocus(key);
        move(event.key === 'ArrowUp' ? -1 : 1);
    };

    const row = (uuid: string, index: number) => {
        const item = byUuid.get(uuid)!;

        if (!editing || categories.length === 0) {
            return <ServerRow key={uuid} item={item} className={index > 0 ? 'dl:mt-2' : undefined} />;
        }

        const key = `server:${uuid}`;

        return (
            <EditRow
                key={uuid}
                item={item}
                categories={categories}
                category={categoryOf(categories, uuid)}
                slot={drag?.kind === 'server' && over === key}
                rowRef={register(key)}
                target={{ ...target({ kind: 'server', uuid }), className: index > 0 ? 'dl:mt-2' : undefined }}
                handle={handle({ kind: 'server', uuid })}
                onKeyDown={(event) =>
                    arrowKey(event, key, (direction) => {
                        const to = stepServer(categories, page, uuid, direction);
                        if (to) {
                            place(uuid, to);
                        }
                    })
                }
                onMove={(category) => place(uuid, { category, before: null })}
            />
        );
    };

    if (categories.length === 0) {
        return <>{page.map(row)}</>;
    }

    return (
        <div className='dl:grid dl:gap-4'>
            {sections.map(({ category, servers }, index) => {
                const key = `category:${category.id}`;
                const shift = (direction: -1 | 1) => {
                    const next = shiftCategory(categories, category.id, direction);

                    return next ? () => commit(next) : null;
                };

                return (
                    <section key={category.id} aria-label={category.name}>
                        <CategoryHeader
                            category={category}
                            count={servers.length}
                            editing={editing}
                            drop={over === key ? (drag?.kind === 'category' ? 'before' : 'into') : null}
                            onToggle={() => onCollapse(category)}
                            edit={{
                                ref: register(key),
                                target: target({ kind: 'category', id: category.id }),
                                handle: handle({ kind: 'category', id: category.id }),
                                onKeyDown: (event) => arrowKey(event, key, (direction) => shift(direction)?.()),
                                onUp: index > 0 ? shift(-1) : null,
                                onDown: shift(1),
                                onEdit: () => onEdit(category),
                                onRemove: () => onRemove(category),
                            }}
                        />
                        {!category.collapsed && (
                            <div className='dl:relative dl:mt-1 dl:pl-3'>
                                <span className={cn('dl:absolute dl:inset-y-0 dl:left-0 dl:w-1 dl:rounded-full', tone(category.color).bar)} aria-hidden />
                                {servers.length > 0 ? (
                                    servers.map(row)
                                ) : editing ? (
                                    <div {...target({ kind: 'category', id: category.id })}>
                                        <DropSlot className='dl:flex dl:items-center dl:justify-center dl:border-border dl:bg-transparent dl:text-xs dl:text-muted-foreground'>Drop servers here</DropSlot>
                                    </div>
                                ) : (
                                    <p className='dl:py-2 dl:text-xs dl:text-muted-foreground'>{category.servers.length > 0 ? 'Its servers are on other pages.' : 'No servers yet. Use Arrange to add some.'}</p>
                                )}
                            </div>
                        )}
                    </section>
                );
            })}
            {(other.length > 0 || editing) && (
                <section aria-label='Other servers' {...(editing ? target({ kind: 'other' }) : {})}>
                    <h2 className={cn('dl:flex dl:items-center dl:gap-2 dl:rounded-sm dl:py-2 dl:text-sm dl:font-medium dl:text-muted-foreground', over === 'other' && 'dl:outline-2 dl:outline-dashed dl:outline-primary')}>
                        Other servers
                        <Badge size='sm' variant='soft' aria-label={`${other.length} ${other.length === 1 ? 'server' : 'servers'}`}>
                            {other.length}
                        </Badge>
                    </h2>
                    <div className='dl:mt-1'>{other.map(row)}</div>
                </section>
            )}
        </div>
    );
}
