import { createContext, useContext } from 'react';
import type { NavItem } from '@pterodactyl/sdk/theme';

/** The server navigation before the user's order, which the Arrange tabs dialog lists. */
export const TabsContext = createContext<readonly NavItem[] | null>(null);

export const useDefaultTabs = () => useContext(TabsContext);
