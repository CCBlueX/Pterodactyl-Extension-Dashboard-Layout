import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react';
import { ChevronDown, ChevronUp, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { Badge, Button, Icon, NamedIcon, cn } from '@pterodactyl/sdk';
import type { Category } from '../api';
import { tone } from '../lib/colors';

/** How a header shows a drag: a slot for a category dropped before it, or an outline for a server dropped into it. */
export type HeaderDrop = 'before' | 'into' | null;

interface Props {
    category: Category;
    /** Servers of the category on this page. */
    count: number;
    editing: boolean;
    drop: HeaderDrop;
    onToggle: () => void;
    /** The edit mode's controls; up and down are null at either end. */
    edit?: {
        ref: Ref<HTMLDivElement>;
        target: HTMLAttributes<HTMLElement>;
        handle: HTMLAttributes<HTMLElement>;
        onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
        onUp: (() => void) | null;
        onDown: (() => void) | null;
        onEdit: () => void;
        onRemove: () => void;
    };
}

export const DropSlot = ({ className, children }: { className?: string; children?: ReactNode }) => (
    <div className={cn('dl:h-12 dl:rounded-sm dl:border-2 dl:border-dashed dl:border-primary/60 dl:bg-primary/5', className)} aria-hidden>
        {children}
    </div>
);

export default function CategoryHeader({ category, count, editing, drop, onToggle, edit }: Props) {
    const color = tone(category.color);
    const toggle = (
        <button type='button' className='dl:flex dl:min-w-0 dl:flex-1 dl:cursor-pointer dl:items-center dl:gap-2 dl:py-2 dl:text-left' aria-expanded={!category.collapsed} onClick={onToggle}>
            <Icon icon={ChevronDown} className={cn('dl:size-4 dl:shrink-0 dl:text-muted-foreground dl:transition-transform', category.collapsed && 'dl:-rotate-90')} aria-hidden />
            <NamedIcon name={category.icon} size={16} className={cn('dl:shrink-0', color.text)} aria-hidden />
            <span className='dl:truncate dl:text-sm dl:font-medium dl:text-foreground'>{category.name}</span>
            <Badge size='sm' variant='soft' aria-label={`${count} ${count === 1 ? 'server' : 'servers'}`}>
                {count}
            </Badge>
        </button>
    );

    if (!editing || !edit) {
        return <h2 className='dl:flex dl:items-center'>{toggle}</h2>;
    }

    return (
        <div {...edit.target}>
            {drop === 'before' && <DropSlot className='dl:mb-2 dl:h-10' />}
            <div
                ref={edit.ref}
                tabIndex={0}
                aria-label={`Category ${category.name}. Alt+Up or Alt+Down moves it.`}
                className={cn('dl:flex dl:items-center dl:gap-1 dl:rounded-sm dl:px-1 dl:outline-none dl:focus-visible:ring-2 dl:focus-visible:ring-primary', drop === 'into' && 'dl:outline-2 dl:outline-dashed dl:outline-primary')}
                onKeyDown={edit.onKeyDown}
            >
                <span {...edit.handle} className='dl:flex dl:cursor-grab dl:p-1 dl:text-muted-foreground' title='Drag to move'>
                    <Icon icon={GripVertical} className='dl:size-4' aria-hidden />
                </span>
                <h2 className='dl:flex dl:min-w-0 dl:flex-1 dl:items-center'>{toggle}</h2>
                <Button.Text size='xsmall' aria-label={`Move ${category.name} up`} disabled={!edit.onUp} onClick={edit.onUp ?? undefined}>
                    <Icon icon={ChevronUp} aria-hidden />
                </Button.Text>
                <Button.Text size='xsmall' aria-label={`Move ${category.name} down`} disabled={!edit.onDown} onClick={edit.onDown ?? undefined}>
                    <Icon icon={ChevronDown} aria-hidden />
                </Button.Text>
                <Button.Text size='xsmall' aria-label={`Edit ${category.name}`} onClick={edit.onEdit}>
                    <Icon icon={Pencil} aria-hidden />
                </Button.Text>
                <Button.Text size='xsmall' aria-label={`Delete ${category.name}`} onClick={edit.onRemove}>
                    <Icon icon={Trash2} aria-hidden />
                </Button.Text>
            </div>
        </div>
    );
}
