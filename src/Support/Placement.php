<?php

declare(strict_types=1);

namespace DashboardLayout\Support;

final class Placement
{
    /**
     * The category order and server placement to store from a saved layout. Categories the user does
     * not own and servers they cannot place are dropped; a server sits in its first category only.
     * Owned categories the request leaves out keep their servers and follow the requested ones.
     *
     * @param  list<array{id: int, servers: list<string>}>  $requested
     * @param  array<int, list<string>>  $existing  the user's categories of the scope in order, with their server uuids
     * @param  array<string, int>  $placeable  server id by uuid, for the servers the user may place
     * @return list<array{id: int, servers: list<string>}>
     */
    public static function merge(array $requested, array $existing, array $placeable): array
    {
        $result = [];
        $taken = [];
        $placed = [];

        $place = static function (int $id, array $uuids) use (&$result, &$taken, &$placed, $placeable): void {
            $servers = [];

            foreach ($uuids as $uuid) {
                if (isset($placeable[$uuid]) && ! isset($placed[$uuid])) {
                    $placed[$uuid] = true;
                    $servers[] = $uuid;
                }
            }

            $taken[$id] = true;
            $result[] = ['id' => $id, 'servers' => $servers];
        };

        foreach ($requested as $category) {
            if (array_key_exists($category['id'], $existing) && ! isset($taken[$category['id']])) {
                $place($category['id'], $category['servers']);
            }
        }

        foreach ($existing as $id => $uuids) {
            if (! isset($taken[$id])) {
                $place($id, $uuids);
            }
        }

        return $result;
    }

    /**
     * Every server uuid a request and the stored layout mention, to look up in one query.
     *
     * @param  list<array{id: int, servers: list<string>}>  $requested
     * @param  array<int, list<string>>  $existing
     * @return list<string>
     */
    public static function uuids(array $requested, array $existing): array
    {
        $uuids = [];

        foreach ($requested as $category) {
            array_push($uuids, ...$category['servers']);
        }

        foreach ($existing as $servers) {
            array_push($uuids, ...$servers);
        }

        return array_values(array_unique($uuids));
    }
}
