import { useEffect, useMemo, useState } from 'react';
import { Input, NamedIcon, loadIconNames } from '@pterodactyl/sdk';

const SHOWN = 48;

// Shown before the user types: icons that fit a group of game servers.
const STARTERS = ['folder', 'server', 'gamepad-2', 'swords', 'pickaxe', 'box', 'globe', 'star', 'heart', 'flame', 'shield', 'users', 'crown', 'rocket', 'zap', 'puzzle', 'wrench', 'database', 'cloud', 'map', 'castle', 'trees', 'sword', 'trophy'];

/** A searchable grid of the panel's lucide icons. */
export default function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
    const [names, setNames] = useState<readonly string[]>([]);
    const [search, setSearch] = useState('');

    useEffect(() => {
        let active = true;
        loadIconNames().then((loaded) => active && setNames(loaded));

        return () => {
            active = false;
        };
    }, []);

    const matches = useMemo(() => {
        const query = search.trim().toLowerCase().replace(/\s+/g, '-');

        if (query === '') {
            // The chosen icon stays visible even when it is not a starter.
            return [...new Set([...STARTERS, value])].filter((name) => names.includes(name));
        }

        return names.filter((name) => name.includes(query)).slice(0, SHOWN);
    }, [names, search, value]);

    return (
        <div className='dl:grid dl:gap-2'>
            <Input id='dl-icon' placeholder='Search icons' value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
            <div className='dl:grid dl:max-h-36 dl:grid-cols-8 dl:gap-1 dl:overflow-y-auto dl:rounded-sm dl:bg-sunken dl:p-1.5' role='listbox' aria-label='Icons'>
                {matches.map((name) => (
                    <button
                        key={name}
                        type='button'
                        role='option'
                        aria-selected={name === value}
                        aria-label={name}
                        title={name}
                        className={`dl:flex dl:aspect-square dl:items-center dl:justify-center dl:rounded-sm dl:text-foreground dl:hover:bg-card ${name === value ? 'dl:bg-primary dl:text-primary-foreground dl:hover:bg-primary' : ''}`}
                        onClick={() => onChange(name)}
                    >
                        <NamedIcon name={name} size={16} />
                    </button>
                ))}
                {names.length > 0 && matches.length === 0 && <p className='dl:col-span-8 dl:p-2 dl:text-xs dl:text-muted-foreground'>No icon matches.</p>}
            </div>
        </div>
    );
}
