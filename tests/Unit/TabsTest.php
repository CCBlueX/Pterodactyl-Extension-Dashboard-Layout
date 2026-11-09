<?php

declare(strict_types=1);

namespace DashboardLayout\Tests\Unit;

use DashboardLayout\Support\Tabs;
use PHPUnit\Framework\TestCase;

final class TabsTest extends TestCase
{
    public function test_keys_are_unique_and_the_console_cannot_be_hidden(): void
    {
        $this->assertSame(
            ['order' => [':files', ':index', 'tickets:main'], 'hidden' => [':files', 'tickets:main']],
            Tabs::clean([':files', ':index', ':files', 'tickets:main'], [':index', ':files', 'tickets:main', ':files']),
        );
    }

    public function test_lists_are_capped(): void
    {
        $keys = array_map(static fn (int $i): string => ":tab{$i}", range(1, Tabs::MAX + 5));

        $this->assertCount(Tabs::MAX, Tabs::clean($keys, $keys)['order']);
        $this->assertCount(Tabs::MAX, Tabs::clean($keys, $keys)['hidden']);
    }
}
