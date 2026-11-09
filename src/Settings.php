<?php

declare(strict_types=1);

namespace DashboardLayout;

use Pterodactyl\Services\Extensions\ExtensionSettingsRegistry;

final readonly class Settings
{
    public function __construct(private ExtensionSettingsRegistry $registry) {}

    /** Whether users may put images behind their server pages. */
    public function backgrounds(): bool
    {
        return (bool) ($this->registry->get('dashboard-layout')?->get('backgrounds') ?? true);
    }
}
