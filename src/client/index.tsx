import './styles.css';
import { definePterodactylExtension } from '@pterodactyl/sdk';
import ArrangeTabs from './components/ArrangeTabs';
import ServerLayout from './views/ServerLayout';

export default definePterodactylExtension({
    setup({ views, slots }) {
        views.override('dashboard.serverList', { load: () => import('./views/ServerList') });
        views.override('layout.server', ServerLayout);
        slots.register('server.navigation.after', ArrangeTabs);
    },
});
