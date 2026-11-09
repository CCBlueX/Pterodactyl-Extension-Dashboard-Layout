<?php

declare(strict_types=1);

namespace DashboardLayout\Support;

use RuntimeException;

final class StaleLayout extends RuntimeException
{
    public function __construct(public readonly int $revision)
    {
        parent::__construct('The layout changed in another tab.');
    }
}
