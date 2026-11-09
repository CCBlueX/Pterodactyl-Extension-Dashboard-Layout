<?php

declare(strict_types=1);

namespace DashboardLayout;

use Pterodactyl\Extensions\ExtensionProvider;
use Pterodactyl\Services\Extensions\ExtensionSettingDefinition;
use Pterodactyl\Services\Extensions\ExtensionSettingsDefinition;

class DashboardLayoutProvider extends ExtensionProvider
{
    public function boot(): void
    {
        $this->registerApiRoutes();
        $this->loadExtensionMigrations();

        $this->registerSettings(new ExtensionSettingsDefinition($this->settings(), [
            ExtensionSettingDefinition::make('backgrounds', 'backgrounds', true, ['boolean'])
                ->label('Server backgrounds')
                ->help('Lets users put an image of their choice behind their server pages.')
                ->field('toggle'),
        ]));
    }
}
