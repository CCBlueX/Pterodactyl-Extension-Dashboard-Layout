import { useState } from 'react';
import { Button, Dialog, Input, Label, NamedIcon, Select } from '@pterodactyl/sdk';
import type { Category, CategoryInput } from '../api';
import { COLOR_OPTIONS, tone, type Color } from '../lib/colors';
import IconPicker from './IconPicker';

interface Props {
    category: Category | null;
    onClose: () => void;
    /** Settles to whether the category was saved; the dialog stays open otherwise. */
    onSave: (input: CategoryInput) => Promise<boolean>;
}

export default function CategoryDialog({ category, onClose, onSave }: Props) {
    const [input, setInput] = useState<CategoryInput>(category ? { name: category.name, color: category.color, icon: category.icon } : { name: '', color: 'primary', icon: 'folder' });
    const [pending, setPending] = useState(false);
    const set = (changes: Partial<CategoryInput>) => setInput((current) => ({ ...current, ...changes }));
    const name = input.name.trim();

    const save = async () => {
        setPending(true);
        const saved = await onSave({ ...input, name });
        setPending(false);

        if (saved) {
            onClose();
        }
    };

    return (
        <Dialog open onClose={onClose} title={category ? 'Edit category' : 'New category'} preventExternalClose={pending}>
            <div className='dl:grid dl:gap-4'>
                <div className='dl:grid dl:gap-4 dl:sm:grid-cols-[minmax(0,1fr)_9rem]'>
                    <div>
                        <Label htmlFor='dl-name'>Name</Label>
                        <Input id='dl-name' maxLength={64} placeholder='Minigames' value={input.name} onChange={(event) => set({ name: event.currentTarget.value })} />
                    </div>
                    <div>
                        <Label htmlFor='dl-color'>Colour</Label>
                        <Select id='dl-color' value={input.color} onChange={(value) => set({ color: value as Color })} options={COLOR_OPTIONS} />
                    </div>
                </div>
                <div>
                    <div className='dl:mb-1 dl:flex dl:items-center dl:justify-between dl:gap-3'>
                        <Label htmlFor='dl-icon'>Icon</Label>
                        <span className='dl:inline-flex dl:items-center dl:gap-2 dl:text-sm dl:font-medium dl:text-foreground' aria-hidden>
                            <NamedIcon name={input.icon} size={16} className={tone(input.color).text} />
                            {name || 'Preview'}
                        </span>
                    </div>
                    <IconPicker value={input.icon} onChange={(icon) => set({ icon })} />
                </div>
            </div>
            <Dialog.Footer>
                <Button.Text className='dl:w-full dl:sm:w-auto' disabled={pending} onClick={onClose}>
                    Cancel
                </Button.Text>
                <Button className='dl:w-full dl:sm:w-auto' disabled={name === ''} isLoading={pending} onClick={() => void save()}>
                    {category ? 'Save' : 'Create'}
                </Button>
            </Dialog.Footer>
        </Dialog>
    );
}
