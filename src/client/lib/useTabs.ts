import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpErrorToHuman, toast } from '@pterodactyl/sdk';
import { getTabs, keys, saveTabs, type TabPreferences } from '../api';

export const DEFAULT_TABS: TabPreferences = { order: [], hidden: [] };

/** The user's server navigation order and hidden tabs; changes show at once and are saved. */
export function useTabs() {
    const queryClient = useQueryClient();
    const query = useQuery({ queryKey: keys.tabs, queryFn: getTabs, staleTime: 60_000 });
    const saving = useMutation({
        mutationFn: (tabs: TabPreferences) => saveTabs(tabs),
        onMutate: (tabs) => {
            void queryClient.cancelQueries({ queryKey: keys.tabs });
            queryClient.setQueryData(keys.tabs, tabs);
        },
        onSuccess: (tabs) => queryClient.setQueryData(keys.tabs, tabs),
        onError: (error) => {
            toast.error(httpErrorToHuman(error));
            void queryClient.invalidateQueries({ queryKey: keys.tabs });
        },
    });

    return { query, tabs: query.data ?? DEFAULT_TABS, save: saving.mutate };
}
