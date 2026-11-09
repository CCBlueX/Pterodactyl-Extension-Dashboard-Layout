import { useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { httpErrorToHuman, toast } from '@pterodactyl/sdk';
import type { DashboardScope } from '@pterodactyl/sdk/theme';
import { createCategory, deleteCategory, getLayout, keys, saveLayout, statusOf, updateCategory, type Category, type CategoryInput, type Layout } from '../api';

/**
 * The layout of a dashboard scope and its changes. Changes show at once and reach the server one at a
 * time; saves of the whole layout carry the revision they started from, so a save from a stale tab is
 * refused (409), the newer layout is loaded and later queued changes are dropped.
 */
export function useLayout(scope: DashboardScope) {
    const queryClient = useQueryClient();
    const key = keys.layout(scope);
    const query = useQuery({ queryKey: key, queryFn: () => getLayout(scope), refetchOnWindowFocus: false });
    const chain = useRef<Promise<unknown>>(Promise.resolve());
    const pending = useRef(0);
    const epoch = useRef(0);
    const saveQueued = useRef(false);

    const show = (change: (layout: Layout) => Layout) => {
        void queryClient.cancelQueries({ queryKey: key });
        queryClient.setQueryData<Layout>(key, (layout) => (layout ? change(layout) : layout));
    };

    /** Runs a request after the ones before it; the promise tells whether it succeeded. */
    const run = (request: () => Promise<Layout>): Promise<boolean> => {
        const started = epoch.current;
        pending.current++;

        const result = chain.current.then(async () => {
            if (started !== epoch.current) {
                pending.current--;

                return false;
            }

            try {
                const layout = await request();
                // Changes queued behind this one are already on screen; only take the revision.
                queryClient.setQueryData<Layout>(key, (shown) => (pending.current > 1 && shown ? { ...shown, revision: layout.revision } : layout));

                return true;
            } catch (error) {
                epoch.current++;
                saveQueued.current = false;
                toast.error(statusOf(error) === 409 ? 'The layout changed in another tab. Showing the latest one.' : httpErrorToHuman(error));
                void queryClient.invalidateQueries({ queryKey: key });

                return false;
            } finally {
                pending.current--;
            }
        });
        chain.current = result;

        return result;
    };

    /** Shows a new category order and placement and saves the whole layout. */
    const arrange = (categories: Category[]) => {
        show((layout) => ({ ...layout, categories }));

        if (!saveQueued.current) {
            saveQueued.current = true;
            void run(() => {
                saveQueued.current = false;

                return saveLayout(queryClient.getQueryData<Layout>(key)!);
            });
        }
    };

    const setCollapsed = (id: number, collapsed: boolean) => {
        show((layout) => ({ ...layout, categories: layout.categories.map((category) => (category.id === id ? { ...category, collapsed } : category)) }));

        return run(() => updateCategory(id, { collapsed }));
    };

    return {
        query,
        layout: query.data,
        arrange,
        setCollapsed,
        create: (input: CategoryInput) => run(() => createCategory(scope, input)),
        update: (id: number, input: CategoryInput) => run(() => updateCategory(id, input)),
        remove: (id: number) => run(() => deleteCategory(id)),
    };
}
