import { useState } from 'react';
import { ArrowUpDown, Check, FolderPlus } from 'lucide-react';
import { Button, Dialog, Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Icon, NewButton, PageHeading, Pagination, Spinner, Switch, httpErrorToHuman } from '@pterodactyl/sdk';
import { Slot, type ViewProps } from '@pterodactyl/sdk/theme';
import type { Category } from '../api';
import Arrangement from '../components/Arrangement';
import CategoryDialog from '../components/CategoryDialog';
import NoServers from '../components/NoServers';
import { useLayout } from '../lib/useLayout';

/** The classic server list, grouped into the user's categories, with an Arrange mode to sort them. */
export default function ServerList({ model, className }: ViewProps<'dashboard.serverList'>) {
    const others = model.scope === 'others';
    const { pagination } = model;
    const layout = useLayout(model.scope);
    const categories = layout.layout?.categories ?? [];
    const [editing, setEditing] = useState(false);
    const [dialog, setDialog] = useState<Category | 'new' | null>(null);
    const [removing, setRemoving] = useState<Category | null>(null);
    const [deleting, setDeleting] = useState(false);

    const remove = async (category: Category) => {
        setDeleting(true);
        await layout.remove(category.id);
        setDeleting(false);
        setRemoving(null);
    };

    return (
        <div className={className}>
            <PageHeading
                title='Servers'
                className='dl:mb-4'
                actions={
                    <div className='dl:flex dl:flex-wrap dl:items-center dl:justify-end dl:gap-3'>
                        {model.canViewOthers && !editing && (
                            <Switch
                                checked={others}
                                onChange={() => model.actions.setScope(others ? 'mine' : 'others')}
                                label={others ? "Showing others' servers" : 'Showing your servers'}
                                controlPosition='end'
                                className='dl:gap-2'
                            />
                        )}
                        {editing ? (
                            <>
                                <NewButton size='small' icon={FolderPlus} onClick={() => setDialog('new')}>
                                    New category
                                </NewButton>
                                <Button size='small' onClick={() => setEditing(false)}>
                                    <Icon icon={Check} aria-hidden /> Done
                                </Button>
                            </>
                        ) : (
                            <Button.Text size='small' disabled={!layout.layout} onClick={() => setEditing(true)}>
                                <Icon icon={ArrowUpDown} aria-hidden /> Arrange
                            </Button.Text>
                        )}
                    </div>
                }
            />
            <Slot name='dashboard.before' />
            {layout.query.isError && (
                <div className='dl:mb-3 dl:flex dl:flex-wrap dl:items-center dl:gap-2 dl:text-xs dl:text-destructive' role='alert'>
                    <span>Your categories could not load: {httpErrorToHuman(layout.query.error)}</span>
                    <Button.Text size='xsmall' isLoading={layout.query.isFetching} onClick={() => void layout.query.refetch()}>
                        Retry
                    </Button.Text>
                </div>
            )}
            {editing && categories.length === 0 && (
                <Empty size='compact' className='dl:mb-4 dl:rounded-sm dl:border dl:border-border dl:bg-card'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <FolderPlus />
                        </EmptyMedia>
                        <EmptyTitle>No categories yet</EmptyTitle>
                        <EmptyDescription>Create a category, then drag servers into it.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}
            {pagination ? (
                <Pagination
                    data={{
                        data: [...model.servers],
                        meta: {
                            pagination: {
                                total: pagination.total,
                                count: pagination.count,
                                per_page: pagination.perPage,
                                current_page: pagination.currentPage,
                                total_pages: pagination.totalPages,
                            },
                        },
                    }}
                    onPageSelect={model.actions.setPage}
                >
                    {({ items }) =>
                        items.length > 0 ? (
                            <Arrangement
                                items={items}
                                categories={categories}
                                editing={editing}
                                onArrange={layout.arrange}
                                onCollapse={(category) => void layout.setCollapsed(category.id, !category.collapsed)}
                                onEdit={setDialog}
                                onRemove={setRemoving}
                            />
                        ) : (
                            <NoServers model={model} />
                        )
                    }
                </Pagination>
            ) : (
                <Spinner centered size='large' />
            )}
            <Slot name='dashboard.after' />
            {dialog !== null && (
                <CategoryDialog
                    category={dialog === 'new' ? null : dialog}
                    onClose={() => setDialog(null)}
                    onSave={(input) => (dialog === 'new' ? layout.create(input) : layout.update(dialog.id, input))}
                />
            )}
            <Dialog.Confirm open={removing !== null} onClose={() => setRemoving(null)} title={`Delete ${removing?.name}?`} confirm='Delete' pending={deleting} onConfirmed={() => removing && void remove(removing)}>
                Its servers move to Other servers. No server is changed.
            </Dialog.Confirm>
        </div>
    );
}
