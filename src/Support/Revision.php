<?php

declare(strict_types=1);

namespace DashboardLayout\Support;

final class Revision
{
    /**
     * The revision a save stores, or StaleLayout when the client edited an older layout than the
     * stored one (or claims one that was never handed out).
     *
     * @throws StaleLayout
     */
    public static function after(int $stored, int $given): int
    {
        if ($given !== $stored) {
            throw new StaleLayout($stored);
        }

        return $stored + 1;
    }
}
