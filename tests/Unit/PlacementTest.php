<?php

declare(strict_types=1);

namespace DashboardLayout\Tests\Unit;

use DashboardLayout\Support\Placement;
use PHPUnit\Framework\TestCase;

final class PlacementTest extends TestCase
{
    private const array PLACEABLE = ['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4];

    public function test_the_requested_order_and_placement_are_kept(): void
    {
        $merged = Placement::merge(
            [['id' => 2, 'servers' => ['c', 'a']], ['id' => 1, 'servers' => ['b']]],
            [1 => ['a'], 2 => ['b']],
            self::PLACEABLE,
        );

        $this->assertSame([['id' => 2, 'servers' => ['c', 'a']], ['id' => 1, 'servers' => ['b']]], $merged);
    }

    public function test_foreign_categories_and_servers_are_dropped(): void
    {
        $merged = Placement::merge(
            [['id' => 9, 'servers' => ['a']], ['id' => 1, 'servers' => ['x', 'a', 'gone']]],
            [1 => []],
            self::PLACEABLE,
        );

        $this->assertSame([['id' => 1, 'servers' => ['a']]], $merged);
    }

    public function test_a_server_stays_in_its_first_category(): void
    {
        $merged = Placement::merge(
            [['id' => 1, 'servers' => ['a', 'a']], ['id' => 2, 'servers' => ['a', 'b']], ['id' => 1, 'servers' => ['c']]],
            [1 => [], 2 => []],
            self::PLACEABLE,
        );

        $this->assertSame([['id' => 1, 'servers' => ['a']], ['id' => 2, 'servers' => ['b']]], $merged);
    }

    public function test_categories_left_out_keep_their_servers_and_follow(): void
    {
        $merged = Placement::merge(
            [['id' => 2, 'servers' => ['a']]],
            [1 => ['a', 'b'], 2 => [], 3 => ['d']],
            self::PLACEABLE,
        );

        $this->assertSame([['id' => 2, 'servers' => ['a']], ['id' => 1, 'servers' => ['b']], ['id' => 3, 'servers' => ['d']]], $merged);
    }

    public function test_servers_the_user_lost_are_dropped_from_kept_categories(): void
    {
        $this->assertSame([['id' => 1, 'servers' => ['b']]], Placement::merge([], [1 => ['lost', 'b']], self::PLACEABLE));
    }

    public function test_uuids_lists_every_server_once(): void
    {
        $this->assertSame(['a', 'b', 'c'], Placement::uuids([['id' => 1, 'servers' => ['a', 'b']]], [1 => ['b'], 2 => ['c', 'a']]));
        $this->assertSame([], Placement::uuids([], []));
    }
}
