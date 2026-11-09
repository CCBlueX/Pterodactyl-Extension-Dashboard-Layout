<?php

declare(strict_types=1);

namespace DashboardLayout\Tests\Unit;

use DashboardLayout\Support\Revision;
use DashboardLayout\Support\StaleLayout;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class RevisionTest extends TestCase
{
    /** @return array<string, array{int, int}> */
    public static function stale(): array
    {
        return [
            'older tab' => [4, 3],
            'never handed out' => [4, 5],
            'first save after another tab saved' => [1, 0],
        ];
    }

    public function test_a_save_of_the_current_revision_advances_it(): void
    {
        $this->assertSame(1, Revision::after(0, 0));
        $this->assertSame(8, Revision::after(7, 7));
    }

    #[DataProvider('stale')]
    public function test_a_save_of_another_revision_is_stale(int $stored, int $given): void
    {
        try {
            Revision::after($stored, $given);
            $this->fail('The save was accepted.');
        } catch (StaleLayout $exception) {
            $this->assertSame($stored, $exception->revision);
        }
    }
}
