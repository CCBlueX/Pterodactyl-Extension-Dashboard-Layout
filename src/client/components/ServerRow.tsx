import { ListRow } from '@pterodactyl/sdk';
import { Slot, View, type ServerListItem, type UiTone } from '@pterodactyl/sdk/theme';

/** Running is good, starting and stopping are on their way, and anything else is down. */
function status({ state }: ServerListItem): UiTone {
    if (state.kind !== 'ready' || state.power === 'offline') {
        return 'danger';
    }

    return state.power === 'running' ? 'success' : 'warning';
}

/** A server as the classic list draws it, with the row slots around its card. */
export default function ServerRow({ item, className }: { item: ServerListItem; className?: string }) {
    const { server } = item;

    return (
        <ListRow destination={{ to: '/server/$id', params: { id: item.identifier } }} aria-label={item.name} status={status(item)} className={`dl:grid dl:grid-cols-12 dl:gap-4 ${className ?? ''}`}>
            <Slot name='dashboard.serverRow.before' data={server} />
            <div className='dl:col-span-12'>
                <View name='dashboard.serverCard' server={server} />
            </div>
            <Slot name='dashboard.serverRow.metrics.after' data={server} />
            <Slot name='dashboard.serverRow.after' data={server} />
        </ListRow>
    );
}
