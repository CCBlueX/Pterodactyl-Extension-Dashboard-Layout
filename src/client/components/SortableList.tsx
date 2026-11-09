import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GripVertical } from 'lucide-react';
import { Icon, cn } from '@pterodactyl/sdk';
import { move } from '../lib/tabs';

interface Props<T> {
    items: readonly T[];
    keyOf: (item: T) => string;
    label: (item: T) => string;
    onMove: (keys: string[]) => void;
    children: (item: T) => ReactNode;
}

/** A list reordered by dragging a row, or by focusing it and pressing Alt+Up/Down. */
export default function SortableList<T>({ items, keyOf, label, onMove, children }: Props<T>) {
    // The order while dragging, until the drop commits it.
    const [draft, setDraft] = useState<string[] | null>(null);
    const order = draft ? draft.flatMap((key) => items.filter((item) => keyOf(item) === key)) : items;
    const [dragging, setDragging] = useState<string | null>(null);
    const [focus, setFocus] = useState<string | null>(null);
    const rows = useRef(new Map<string, HTMLLIElement>());

    useEffect(() => {
        if (focus !== null) {
            rows.current.get(focus)?.focus();
        }
    }, [items, focus]);

    const commit = (next: readonly T[]) => {
        const keys = next.map(keyOf);
        setDraft(null);

        if (keys.join() !== items.map(keyOf).join()) {
            onMove(keys);
        }
    };

    return (
        <ul className='dl:grid dl:gap-2'>
            {order.map((item, index) => {
                const key = keyOf(item);

                return (
                    <li
                        key={key}
                        ref={(node) => void (node ? rows.current.set(key, node) : rows.current.delete(key))}
                        tabIndex={0}
                        draggable
                        aria-label={`${label(item)}, position ${index + 1} of ${order.length}. Alt+Up or Alt+Down moves it.`}
                        className={cn('dl:flex dl:items-center dl:gap-2 dl:rounded-sm dl:bg-sunken dl:py-2 dl:pr-3 dl:pl-1.5 dl:outline-none dl:focus-visible:ring-2 dl:focus-visible:ring-primary', dragging === key && 'dl:opacity-50')}
                        onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = 'move';
                            event.dataTransfer.setData('text/plain', key);
                            setDragging(key);
                        }}
                        onDragOver={(event) => {
                            if (dragging === null || dragging === key) {
                                return;
                            }
                            event.preventDefault();
                            setDraft(move(order, order.findIndex((other) => keyOf(other) === dragging), index).map(keyOf));
                        }}
                        onDrop={(event) => event.preventDefault()}
                        onDragEnd={() => {
                            setDragging(null);
                            commit(order);
                        }}
                        onKeyDown={(event) => {
                            if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.target !== event.currentTarget) {
                                return;
                            }
                            event.preventDefault();
                            const to = index + (event.key === 'ArrowUp' ? -1 : 1);
                            if (to >= 0 && to < order.length) {
                                setFocus(key);
                                commit(move(order, index, to));
                            }
                        }}
                    >
                        <Icon icon={GripVertical} className='dl:size-4 dl:shrink-0 dl:cursor-grab dl:text-muted-foreground' aria-hidden />
                        {children(item)}
                    </li>
                );
            })}
        </ul>
    );
}
