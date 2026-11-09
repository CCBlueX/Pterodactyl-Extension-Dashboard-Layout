import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { queryClient, toast } from '@pterodactyl/sdk';
import { renderView, type RenderedView } from '@pterodactyl/sdk/testing';
import * as api from '../api';
import ServerList from './ServerList';

vi.mock('../api', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../api')>()),
    getLayout: vi.fn(),
    saveLayout: vi.fn(),
    updateCategory: vi.fn(),
    createCategory: vi.fn(),
    deleteCategory: vi.fn(),
}));

const SURVIVAL = 'a1b2c3d4-0000-4000-8000-000000000001';
const CREATIVE = 'e5f6a7b8-0000-4000-8000-000000000002';
const LOBBY = 'c9d0e1f2-0000-4000-8000-000000000003';

const themes = [{ views: { 'dashboard.serverList': ServerList } }];
let rendered: RenderedView | undefined;

afterEach(() => {
    rendered?.unmount();
    rendered = undefined;
    cleanup();
    queryClient.clear();
    vi.clearAllMocks();
});

const category = (id: number, name: string, servers: string[], collapsed = false): api.Category => ({ id, name, color: 'green', icon: 'gamepad-2', collapsed, servers });
const layout = (categories: api.Category[], revision = 3): api.Layout => ({ scope: 'mine', revision, categories });

/** The list over classic with a component in each of its slots, so a missing slot fails the strict render. */
function renderList(categories: api.Category[]) {
    vi.mocked(api.getLayout).mockResolvedValue(layout(categories));
    rendered = renderView('dashboard.serverList', {
        themes,
        prefix: 'dl',
        fixture: 'servers',
        slots: {
            'dashboard.before': () => <span>Before slot</span>,
            'dashboard.after': () => <span>After slot</span>,
            'dashboard.serverRow.before': ({ data }) => <span>Row before {data.attributes.name}</span>,
            'dashboard.serverRow.metrics.after': ({ data }) => <span>Metrics after {data.attributes.name}</span>,
            'dashboard.serverRow.after': ({ data }) => <span>Row after {data.attributes.name}</span>,
        },
    });
}

const rowNames = (root: HTMLElement = document.body) => within(root).getAllByRole('link').map((link) => link.getAttribute('aria-label'));
const section = (name: string) => screen.getByRole('region', { name });
async function arrange() {
    const button = screen.getByRole('button', { name: 'Arrange' }) as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
}
const saved = () => vi.mocked(api.saveLayout).mock.calls.at(-1)?.[0];

test('looks like the classic list without categories and renders every slot', async () => {
    renderList([]);
    await waitFor(() => expect(api.getLayout).toHaveBeenCalledWith('mine'));
    expect(rowNames()).toEqual(['Survival', 'Creative', 'Lobby']);
    expect(screen.getByRole('heading', { name: 'Servers' })).toBeTruthy();
    expect(screen.getByText('Before slot')).toBeTruthy();
    expect(screen.getByText('After slot')).toBeTruthy();
    for (const name of ['Survival', 'Creative', 'Lobby']) {
        expect(screen.getByText(`Row before ${name}`)).toBeTruthy();
        expect(screen.getByText(`Metrics after ${name}`)).toBeTruthy();
        expect(screen.getByText(`Row after ${name}`)).toBeTruthy();
    }
    expect(screen.queryByText('Other servers')).toBeNull();
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Arrange' })).toBeTruthy();
});

test('groups servers into categories and collapses one', async () => {
    vi.mocked(api.updateCategory).mockResolvedValue(layout([category(1, 'Games', [CREATIVE], true)]));
    renderList([category(1, 'Games', [CREATIVE])]);

    await screen.findByRole('region', { name: 'Games' });
    expect(rowNames(section('Games'))).toEqual(['Creative']);
    expect(rowNames(section('Other servers'))).toEqual(['Survival', 'Lobby']);

    const toggle = within(section('Games')).getByRole('button', { name: /Games/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle);

    await waitFor(() => expect(api.updateCategory).toHaveBeenCalledWith(1, { collapsed: true }));
    expect(within(section('Games')).queryByRole('link')).toBeNull();
    expect(within(section('Games')).getByRole('button', { name: /Games/ }).getAttribute('aria-expanded')).toBe('false');
    expect(api.saveLayout).not.toHaveBeenCalled();
});

test('Alt+Down on the last row of a category moves it to the start of the next one', async () => {
    vi.mocked(api.saveLayout).mockImplementation(async (next) => ({ ...next, revision: next.revision + 1 }));
    renderList([category(1, 'Games', [SURVIVAL]), category(2, 'Lobbies', [CREATIVE])]);
    await screen.findByRole('region', { name: 'Games' });
    await arrange();

    fireEvent.keyDown(screen.getByLabelText('Survival. Alt+Up or Alt+Down moves it.'), { key: 'ArrowDown', altKey: true });

    await waitFor(() => expect(api.saveLayout).toHaveBeenCalledTimes(1));
    expect(saved()?.revision).toBe(3);
    expect(saved()?.categories.map((entry) => [entry.id, entry.servers])).toEqual([
        [1, []],
        [2, [SURVIVAL, CREATIVE]],
    ]);
    expect(rowNames(section('Lobbies'))).toEqual(['Survival', 'Creative']);
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('Survival. Alt+Up or Alt+Down moves it.'));
});

test('the Move to select puts a server at the end of a category', async () => {
    vi.mocked(api.saveLayout).mockImplementation(async (next) => ({ ...next, revision: next.revision + 1 }));
    renderList([category(1, 'Games', [CREATIVE])]);
    await screen.findByRole('region', { name: 'Games' });
    await arrange();

    const select = screen.getByLabelText('Move Lobby to');
    act(() => select.focus());
    fireEvent.keyDown(select, { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'Games' }));

    await waitFor(() => expect(api.saveLayout).toHaveBeenCalledTimes(1));
    expect(saved()?.categories.map((entry) => [entry.id, entry.servers])).toEqual([[1, [CREATIVE, LOBBY]]]);
});

test('a save refused as stale loads the newer layout and says so', async () => {
    const error = vi.spyOn(toast, 'error');
    vi.mocked(api.saveLayout).mockRejectedValue(Object.assign(new Error('Conflict'), { response: { status: 409 } }));
    renderList([category(1, 'Games', [SURVIVAL]), category(2, 'Lobbies', [])]);
    await screen.findByRole('region', { name: 'Games' });
    vi.mocked(api.getLayout).mockResolvedValue(layout([category(1, 'Renamed elsewhere', [SURVIVAL, LOBBY])], 7));
    await arrange();

    fireEvent.keyDown(screen.getByLabelText('Survival. Alt+Up or Alt+Down moves it.'), { key: 'ArrowDown', altKey: true });

    await waitFor(() => expect(error).toHaveBeenCalledWith('The layout changed in another tab. Showing the latest one.'));
    await screen.findByRole('region', { name: 'Renamed elsewhere' });
    expect(api.getLayout).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('region', { name: 'Lobbies' })).toBeNull();
    expect(rowNames(section('Renamed elsewhere'))).toEqual(['Survival', 'Lobby']);
});
