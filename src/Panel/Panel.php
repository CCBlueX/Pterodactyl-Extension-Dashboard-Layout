<?php

declare(strict_types=1);

namespace DashboardLayout\Panel;

use Illuminate\Support\Facades\DB;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\User;

/**
 * The only place this extension touches Panel internals.
 */
final readonly class Panel
{
    /**
     * Server ids by uuid, for the given servers the user may place in the scope: the ones they can
     * access on their own dashboard, any server on a root admin's "others" dashboard.
     *
     * @param  list<string>  $uuids
     * @return array<string, int>
     */
    public function placeable(User $user, string $scope, array $uuids): array
    {
        if ($uuids === []) {
            return [];
        }

        $query = $scope === 'others' ? Server::query() : $user->accessibleServers();

        return $query->whereIn('servers.uuid', $uuids)->toBase()->pluck('servers.id', 'servers.uuid')->map(static fn (mixed $id): int => (int) $id)->all();
    }

    /**
     * The server uuids of each category, in their order.
     *
     * @param  list<int>  $categoryIds
     * @return array<int, list<string>>
     */
    public function placements(array $categoryIds): array
    {
        $placed = array_fill_keys($categoryIds, []);

        if ($categoryIds === []) {
            return $placed;
        }

        DB::table('ext_dashboard_layout_placements')
            ->join('servers', 'servers.id', '=', 'ext_dashboard_layout_placements.server_id')
            ->whereIn('ext_dashboard_layout_placements.category_id', $categoryIds)
            ->orderBy('ext_dashboard_layout_placements.position')
            ->get(['ext_dashboard_layout_placements.category_id', 'servers.uuid'])
            ->each(static function (object $row) use (&$placed): void {
                $placed[(int) $row->category_id][] = (string) $row->uuid;
            });

        return $placed;
    }
}
