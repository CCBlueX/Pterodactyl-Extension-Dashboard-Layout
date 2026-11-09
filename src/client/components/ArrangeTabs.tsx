import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown } from 'lucide-react';
import { Button, Dialog, Icon, NamedIcon, Switch, httpErrorToHuman, type SdkServer, type SlotComponentProps } from '@pterodactyl/sdk';
import { getBackground, keys } from '../api';
import { CONSOLE, navItemKey, orderItems } from '../lib/tabs';
import { useDefaultTabs } from '../lib/tabsContext';
import { DEFAULT_TABS, useTabs } from '../lib/useTabs';
import BackgroundPanel from './BackgroundPanel';
import SortableList from './SortableList';
import Tabs from './Tabs';

type Section = 'tabs' | 'background';

/** The server navigation's Arrange button: tab order, hidden tabs and this server's background. */
export default function ArrangeTabs({ data: server, compact }: SlotComponentProps<SdkServer>) {
    const defaults = useDefaultTabs();
    const [open, setOpen] = useState(false);

    // Without the layout layer (another theme replaced it) there is nothing to arrange.
    if (!defaults) {
        return null;
    }

    return (
        <>
            <Button.Text size='xsmall' className={compact ? 'dl:p-1.5' : 'dl:mx-1 dl:shrink-0'} aria-label='Arrange tabs' title='Arrange tabs' onClick={() => setOpen(true)}>
                <Icon icon={ArrowUpDown} aria-hidden />
            </Button.Text>
            {open && <ArrangeDialog server={server} onClose={() => setOpen(false)} />}
        </>
    );
}

function ArrangeDialog({ server, onClose }: { server: SdkServer; onClose: () => void }) {
    const { identifier, name } = server.attributes;
    const defaults = useDefaultTabs() ?? [];
    const { tabs, save } = useTabs();
    const background = useQuery({ queryKey: keys.background(identifier), queryFn: () => getBackground(identifier), staleTime: 60_000 });
    const [section, setSection] = useState<Section>('tabs');
    const items = orderItems(defaults, navItemKey, tabs.order);
    const hidden = new Set(tabs.hidden);

    const toggle = (key: string) => save({ ...tabs, hidden: hidden.has(key) ? tabs.hidden.filter((other) => other !== key) : [...tabs.hidden, key] });

    return (
        <Dialog open onClose={onClose} title='Arrange'>
            {background.data?.enabled && (
                <Tabs<Section>
                    label='Arrange'
                    tabs={[
                        { id: 'tabs', label: 'Tabs' },
                        { id: 'background', label: 'Background' },
                    ]}
                    active={section}
                    onChange={setSection}
                />
            )}
            {section === 'tabs' ? (
                <div className='dl:grid dl:gap-3'>
                    <p className='dl:text-sm dl:text-muted-foreground'>Drag tabs or focus one and press Alt+Up or Alt+Down. Hidden tabs stay reachable by their address.</p>
                    <SortableList items={items} keyOf={navItemKey} label={(item) => item.label} onMove={(order) => save({ ...tabs, order })}>
                        {(item) => {
                            const key = navItemKey(item);

                            return (
                                <>
                                    {item.icon && <NamedIcon name={item.icon} size={16} className='dl:shrink-0 dl:text-muted-foreground' aria-hidden />}
                                    <span className={`dl:min-w-0 dl:flex-1 dl:truncate dl:text-sm ${hidden.has(key) ? 'dl:text-muted-foreground dl:line-through' : 'dl:text-foreground'}`}>{item.label}</span>
                                    <Switch aria-label={`Show ${item.label}`} checked={!hidden.has(key)} disabled={key === CONSOLE} onChange={() => toggle(key)} />
                                </>
                            );
                        }}
                    </SortableList>
                </div>
            ) : background.data ? (
                <BackgroundPanel identifier={identifier} background={background.data} name={name} />
            ) : (
                <div className='dl:flex dl:flex-wrap dl:items-center dl:gap-2 dl:text-xs dl:text-destructive' role='alert'>
                    <span>The background could not load: {httpErrorToHuman(background.error)}</span>
                    <Button.Text size='xsmall' isLoading={background.isFetching} onClick={() => void background.refetch()}>
                        Retry
                    </Button.Text>
                </div>
            )}
            <Dialog.Footer>
                {section === 'tabs' && (
                    <Button.Text className='dl:w-full dl:sm:w-auto' disabled={tabs.order.length === 0 && tabs.hidden.length === 0} onClick={() => save(DEFAULT_TABS)}>
                        Reset to default
                    </Button.Text>
                )}
                <Button className='dl:w-full dl:sm:w-auto' onClick={onClose}>
                    Done
                </Button>
            </Dialog.Footer>
        </Dialog>
    );
}
