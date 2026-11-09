interface Props<T extends string> {
    label: string;
    tabs: { id: T; label: string }[];
    active: T;
    onChange: (tab: T) => void;
}

/** The panel's underlined tab bar. */
export default function Tabs<T extends string>({ label, tabs, active, onChange }: Props<T>) {
    return (
        <div role='tablist' aria-label={label} className='dl:mb-4 dl:flex dl:gap-2 dl:overflow-x-auto dl:border-b dl:border-border dl:text-sm'>
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    type='button'
                    role='tab'
                    aria-selected={tab.id === active}
                    onClick={() => onChange(tab.id)}
                    className={
                        tab.id === active
                            ? 'dl:shrink-0 dl:px-3 dl:py-2 dl:text-foreground dl:shadow-navigation-active'
                            : 'dl:shrink-0 dl:px-3 dl:py-2 dl:text-muted-foreground dl:transition-colors dl:hover:text-foreground'
                    }
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}
