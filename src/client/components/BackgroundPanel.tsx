import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Label, Select, httpErrorToHuman, toast } from '@pterodactyl/sdk';
import { deleteBackground, keys, saveBackground, type Background, type Dim } from '../api';
import Backdrop, { DIMS } from './Backdrop';

const DIM_OPTIONS = (Object.keys(DIMS) as Dim[]).map((value) => ({ value, label: DIMS[value].label }));

/** The image behind this server's pages, for the signed-in user only, with a live preview. */
export default function BackgroundPanel({ identifier, background, name }: { identifier: string; background: Background; name: string }) {
    const queryClient = useQueryClient();
    const [url, setUrl] = useState(background.url ?? '');
    const [dim, setDim] = useState<Dim>(background.dim);
    const update = (result: Background) => queryClient.setQueryData(keys.background(identifier), result);
    const onError = (error: unknown) => toast.error(httpErrorToHuman(error));
    const saving = useMutation({ mutationFn: () => saveBackground(identifier, url.trim(), dim), onSuccess: (result) => (update(result), toast.success('Background saved.')), onError });
    const removal = useMutation({ mutationFn: () => deleteBackground(identifier), onSuccess: (result) => (update(result), setUrl('')), onError });
    const preview = url.trim();
    const changed = preview !== (background.url ?? '') || dim !== background.dim;

    return (
        <div className='dl:grid dl:gap-4'>
            <div className='dl:grid dl:gap-4 dl:sm:grid-cols-[minmax(0,1fr)_9rem]'>
                <div>
                    <Label htmlFor='dl-background-url'>Image URL</Label>
                    <Input id='dl-background-url' type='url' maxLength={2048} placeholder='https://images.example.com/wallpaper.jpg' value={url} onChange={(event) => setUrl(event.currentTarget.value)} />
                </div>
                <div>
                    <Label htmlFor='dl-background-dim'>Dim</Label>
                    <Select id='dl-background-dim' value={dim} onChange={(value) => setDim(value as Dim)} options={DIM_OPTIONS} />
                </div>
            </div>
            <div className='dl:relative dl:aspect-video dl:overflow-hidden dl:rounded-sm dl:border dl:border-border dl:bg-background' aria-label='Preview'>
                <Backdrop url={preview} dim={dim} />
                <div className='dl:absolute dl:inset-x-4 dl:top-4 dl:rounded-sm dl:bg-card dl:p-3 dl:shadow-sm'>
                    <p className='dl:truncate dl:text-sm dl:font-medium dl:text-foreground'>{name}</p>
                    <p className='dl:text-xs dl:text-muted-foreground'>Cards stay as they are; the image shows around them.</p>
                </div>
                {!preview.startsWith('https://') && <p className='dl:absolute dl:inset-x-4 dl:bottom-4 dl:text-xs dl:text-muted-foreground'>Paste an https image URL to preview it.</p>}
            </div>
            <p className='dl:text-xs dl:text-muted-foreground'>Only you see this background. Images have to come from a public https address.</p>
            <div className='dl:flex dl:flex-wrap dl:justify-end dl:gap-2'>
                {background.url && (
                    <Button.Text size='small' isLoading={removal.isPending} disabled={saving.isPending} onClick={() => removal.mutate()}>
                        Remove
                    </Button.Text>
                )}
                <Button size='small' isLoading={saving.isPending} disabled={!preview.startsWith('https://') || !changed || removal.isPending} onClick={() => saving.mutate()}>
                    Save background
                </Button>
            </div>
        </div>
    );
}
