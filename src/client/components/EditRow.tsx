import type { HTMLAttributes, KeyboardEvent, Ref } from 'react';
import { GripVertical } from 'lucide-react';
import { Icon, Label, Select } from '@pterodactyl/sdk';
import type { ServerListItem } from '@pterodactyl/sdk/theme';
import type { Category } from '../api';
import { DropSlot } from './CategoryHeader';
import ServerRow from './ServerRow';

/** The Move to value of the uncategorised group. */
export const NO_CATEGORY = 'none';

interface Props {
    item: ServerListItem;
    categories: readonly Category[];
    category: number | null;
    /** A dragged server would land before this one. */
    slot: boolean;
    rowRef: Ref<HTMLDivElement>;
    target: HTMLAttributes<HTMLElement>;
    handle: HTMLAttributes<HTMLElement>;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
    onMove: (category: number | null) => void;
}

/** A server row in edit mode: a drag handle and a Move to select beside the card, outside its link. */
export default function EditRow({ item, categories, category, slot, rowRef, target, handle, onKeyDown, onMove }: Props) {
    const id = `dl-move-${item.uuid}`;

    return (
        <div {...target}>
            {slot && <DropSlot className='dl:mb-2' />}
            <div
                ref={rowRef}
                tabIndex={0}
                aria-label={`${item.name}. Alt+Up or Alt+Down moves it.`}
                className='dl:flex dl:flex-wrap dl:items-center dl:gap-2 dl:rounded-sm dl:outline-none dl:focus-visible:ring-2 dl:focus-visible:ring-primary dl:sm:flex-nowrap'
                onKeyDown={onKeyDown}
            >
                <span {...handle} className='dl:flex dl:shrink-0 dl:cursor-grab dl:p-1 dl:text-muted-foreground' title='Drag to move'>
                    <Icon icon={GripVertical} className='dl:size-4' aria-hidden />
                </span>
                <div className='dl:min-w-0 dl:flex-1'>
                    <ServerRow item={item} />
                </div>
                {/* Its own line under the card on phones, beside it from sm. */}
                <div className='dl:min-w-0 dl:basis-full dl:pl-8 dl:sm:w-44 dl:sm:shrink-0 dl:sm:basis-auto dl:sm:pl-0'>
                    <Label htmlFor={id} className='dl:sr-only'>
                        Move {item.name} to
                    </Label>
                    <Select
                        id={id}
                        value={category ?? NO_CATEGORY}
                        onChange={(value) => onMove(value === NO_CATEGORY ? null : Number(value))}
                        options={[...categories.map((option) => ({ value: option.id, label: option.name })), { value: NO_CATEGORY, label: 'Other servers' }]}
                    />
                </div>
            </div>
        </div>
    );
}
