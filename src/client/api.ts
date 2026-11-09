import { http } from '@pterodactyl/sdk';
import type { DashboardScope } from '@pterodactyl/sdk/theme';
import type { Color } from './lib/colors';

export interface Category {
    id: number;
    name: string;
    color: Color;
    icon: string;
    collapsed: boolean;
    /** Server uuids in their order, including servers on other pages. */
    servers: string[];
}

export interface Layout {
    scope: DashboardScope;
    revision: number;
    categories: Category[];
}

export interface CategoryInput {
    name: string;
    color: Color;
    icon: string;
}

export interface TabPreferences {
    order: string[];
    hidden: string[];
}

export type Dim = 'light' | 'medium' | 'strong';

export interface Background {
    /** Off when an administrator turned server backgrounds off. */
    enabled: boolean;
    url: string | null;
    dim: Dim;
}

const base = '/api/client/extensions/dashboard-layout';
const server = (id: string) => `/api/client/servers/${id}/extensions/dashboard-layout`;

export const keys = {
    layout: (scope: DashboardScope) => ['dashboard-layout', 'layout', scope] as const,
    tabs: ['dashboard-layout', 'tabs'] as const,
    background: (id: string) => ['dashboard-layout', 'background', id] as const,
};

export const getLayout = async (scope: DashboardScope) => (await http.get<Layout>(`${base}/layout`, { params: { scope } })).data;
/** Answers 409 when another tab saved the layout since `revision`. */
export const saveLayout = async (layout: Layout) =>
    (await http.put<Layout>(`${base}/layout`, { scope: layout.scope, revision: layout.revision, categories: layout.categories.map(({ id, servers }) => ({ id, servers })) })).data;
export const createCategory = async (scope: DashboardScope, input: CategoryInput) => (await http.post<Layout>(`${base}/categories`, { scope, ...input })).data;
export const updateCategory = async (id: number, changes: Partial<CategoryInput> & { collapsed?: boolean }) => (await http.patch<Layout>(`${base}/categories/${id}`, changes)).data;
export const deleteCategory = async (id: number) => (await http.delete<Layout>(`${base}/categories/${id}`)).data;

export const getTabs = async () => (await http.get<TabPreferences>(`${base}/tabs`)).data;
export const saveTabs = async (tabs: TabPreferences) => (await http.put<TabPreferences>(`${base}/tabs`, tabs)).data;

export const getBackground = async (id: string) => (await http.get<Background>(`${server(id)}/background`)).data;
export const saveBackground = async (id: string, url: string, dim: Dim) => (await http.put<Background>(`${server(id)}/background`, { url, dim })).data;
export const deleteBackground = async (id: string) => (await http.delete<Background>(`${server(id)}/background`)).data;

/** The HTTP status of a failed request, if it got an answer. */
export const statusOf = (error: unknown): number | undefined =>
    typeof error === 'object' && error !== null && 'response' in error && typeof error.response === 'object' && error.response !== null && 'status' in error.response && typeof error.response.status === 'number'
        ? error.response.status
        : undefined;
