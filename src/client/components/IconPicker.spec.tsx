import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import IconPicker from './IconPicker';

afterEach(cleanup);

const shown = () => within(screen.getByRole('listbox', { name: 'Icons' })).queryAllByRole('option').map((option) => option.getAttribute('aria-label'));

test('starts with the curated icons, keeps the chosen one and searches every icon', async () => {
    const onChange = vi.fn();
    render(<IconPicker value='bug' onChange={onChange} />);

    await waitFor(() => expect(shown()[0]).toBe('folder'));
    expect(shown()).toHaveLength(25);
    expect(shown().slice(0, 4)).toEqual(['folder', 'server', 'gamepad-2', 'swords']);
    expect(shown().at(-1)).toBe('bug');
    expect(shown()).not.toContain('a-arrow-down');

    fireEvent.change(screen.getByPlaceholderText('Search icons'), { target: { value: 'arrow down' } });
    expect(shown()).toContain('a-arrow-down');

    fireEvent.click(screen.getByRole('option', { name: 'a-arrow-down' }));
    expect(onChange).toHaveBeenCalledWith('a-arrow-down');
});
