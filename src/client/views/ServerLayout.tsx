import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { getBackground, keys } from '../api';
import Backdrop from '../components/Backdrop';
import { arrangeNav } from '../lib/tabs';
import { TabsContext } from '../lib/tabsContext';
import { useTabs } from '../lib/useTabs';

/** The server layout below, with the user's tab order and their background for this server. */
export default function ServerLayout({ model, Default }: ViewProps<'layout.server'>) {
    const { tabs } = useTabs();
    const background = useQuery({ queryKey: keys.background(model.identifier), queryFn: () => getBackground(model.identifier), staleTime: 60_000 }).data;
    const items = useMemo(() => arrangeNav(model.nav.items, tabs), [model.nav.items, tabs]);

    return (
        <TabsContext.Provider value={model.nav.items}>
            {background?.enabled && background.url && <Backdrop url={background.url} dim={background.dim} fixed />}
            <Default model={{ ...model, nav: { items } }} />
        </TabsContext.Provider>
    );
}
