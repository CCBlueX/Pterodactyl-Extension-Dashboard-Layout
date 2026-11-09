import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { queryClient } from '@pterodactyl/sdk';
import { renderView, type RenderedView } from '@pterodactyl/sdk/testing';
import * as api from '../api';
import ArrangeTabs from '../components/ArrangeTabs';
import ServerLayout from './ServerLayout';

vi.mock('../api', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../api')>()),
    getTabs: vi.fn(),
    saveTabs: vi.fn(),
    getBackground: vi.fn(),
    saveBackground: vi.fn(),
    deleteBackground: vi.fn(),
}));

let rendered: RenderedView | undefined;

afterEach(() => {
    rendered?.unmount();
    rendered = undefined;
    cleanup();
    queryClient.clear();
    vi.clearAllMocks();
});

function renderLayout(tabs: api.TabPreferences, background: api.Background = { enabled: true, url: null, dim: 'medium' }) {
    vi.mocked(api.getTabs).mockResolvedValue(tabs);
    vi.mocked(api.getBackground).mockResolvedValue(background);
    rendered = renderView('layout.server', {
        themes: [{ views: { 'layout.server': ServerLayout } }],
        prefix: 'dl',
        fixture: 'owner',
        slots: { 'server.navigation.after': ArrangeTabs },
    });
}

const navKeys = () => [...document.querySelectorAll('[data-nav-item]')].map((link) => link.getAttribute('data-nav-item'));

test('orders the tabs as saved, keeps unknown ones in place and leaves hidden ones out', async () => {
    renderLayout({ order: [':backups', ':files', ':index'], hidden: [':databases', ':index'] });

    await waitFor(() => expect(navKeys()).toEqual([':backups', ':files', ':schedules', ':users', ':index', ':network', ':startup', ':settings', ':activity']));
});

test('the Arrange dialog lists every tab, hides one and resets', async () => {
    vi.mocked(api.saveTabs).mockImplementation(async (tabs) => tabs);
    renderLayout({ order: [], hidden: [':databases'] });

    await waitFor(() => expect(navKeys()).not.toContain(':databases'));
    fireEvent.click(screen.getByRole('button', { name: 'Arrange tabs' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByRole('switch', { name: 'Show Databases' }).getAttribute('aria-checked')).toBe('false');
    expect(within(dialog).getByRole('switch', { name: 'Show Console' }).hasAttribute('data-disabled')).toBe(true);

    fireEvent.click(within(dialog).getByRole('switch', { name: 'Show Files' }));
    await waitFor(() => expect(api.saveTabs).toHaveBeenLastCalledWith({ order: [], hidden: [':databases', ':files'] }));
    await waitFor(() => expect(navKeys()).not.toContain(':files'));

    fireEvent.keyDown(within(dialog).getByLabelText(/^Backups, position 6 of 10/), { key: 'ArrowUp', altKey: true });
    await waitFor(() => expect(api.saveTabs).toHaveBeenLastCalledWith(expect.objectContaining({ order: [':index', ':files', ':databases', ':schedules', ':backups', ':users', ':network', ':startup', ':settings', ':activity'] })));

    fireEvent.click(within(dialog).getByRole('button', { name: 'Reset to default' }));
    await waitFor(() => expect(api.saveTabs).toHaveBeenLastCalledWith({ order: [], hidden: [] }));
    await waitFor(() => expect(navKeys()).toContain(':databases'));
});

test('draws the background behind the pages unless backgrounds are off', async () => {
    renderLayout({ order: [], hidden: [] }, { enabled: true, url: 'https://images.example.com/forest.jpg', dim: 'strong' });

    await waitFor(() => expect(document.querySelector<HTMLElement>('[style*="background-image"]')?.style.backgroundImage).toContain('https://images.example.com/forest.jpg'));
    expect(document.querySelector('[style*="background-image"] > div')?.className).toContain('dl:bg-background/92');

    queryClient.clear();
    renderLayout({ order: [], hidden: [] }, { enabled: false, url: 'https://images.example.com/forest.jpg', dim: 'strong' });
    await waitFor(() => expect(api.getBackground).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(document.querySelector('[style*="background-image"]')).toBeNull();
});

test('the Background tab previews, saves and removes the image', async () => {
    const saved: api.Background = { enabled: true, url: 'https://images.example.com/forest.jpg', dim: 'light' };
    vi.mocked(api.saveBackground).mockResolvedValue(saved);
    vi.mocked(api.deleteBackground).mockResolvedValue({ enabled: true, url: null, dim: 'medium' });
    renderLayout({ order: [], hidden: [] });

    fireEvent.click(await screen.findByRole('button', { name: 'Arrange tabs' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(await within(dialog).findByRole('tab', { name: 'Background' }));

    const save = within(dialog).getByRole('button', { name: 'Save background' }) as HTMLButtonElement;
    fireEvent.change(within(dialog).getByLabelText('Image URL'), { target: { value: 'http://images.example.com/forest.jpg' } });
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText('Image URL'), { target: { value: 'https://images.example.com/forest.jpg' } });
    expect(within(dialog).getByLabelText('Preview').querySelector<HTMLElement>('[style*="background-image"]')?.style.backgroundImage).toContain('forest.jpg');

    fireEvent.click(save);
    await waitFor(() => expect(api.saveBackground).toHaveBeenCalledWith(expect.any(String), 'https://images.example.com/forest.jpg', 'medium'));
    await waitFor(() => expect(document.querySelectorAll('[style*="background-image"]')).toHaveLength(2));

    fireEvent.click(await within(dialog).findByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(api.deleteBackground).toHaveBeenCalled());
    await waitFor(() => expect(document.querySelectorAll('[style*="background-image"]')).toHaveLength(0));
});

test('hides the Background tab when backgrounds are off', async () => {
    renderLayout({ order: [], hidden: [] }, { enabled: false, url: null, dim: 'medium' });

    fireEvent.click(await screen.findByRole('button', { name: 'Arrange tabs' }));
    const dialog = await screen.findByRole('dialog');

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(within(dialog).queryByRole('tab', { name: 'Background' })).toBeNull();
    expect(within(dialog).getByRole('switch', { name: 'Show Files' })).toBeTruthy();
});
