<?php

declare(strict_types=1);

namespace DashboardLayout;

use DashboardLayout\Models\Category;
use DashboardLayout\Models\Layout;
use DashboardLayout\Panel\Panel;
use DashboardLayout\Support\Placement;
use DashboardLayout\Support\Revision;
use DashboardLayout\Support\StaleLayout;
use Illuminate\Support\Facades\DB;
use Pterodactyl\Models\User;

/**
 * Reads and stores a user's dashboard layout of one scope.
 */
final readonly class Layouts
{
    public function __construct(private Panel $panel) {}

    /** @return array{scope: string, revision: int, categories: list<array<string, mixed>>} */
    public function present(User $user, string $scope): array
    {
        $categories = Category::of($user->id, $scope)->get();
        $servers = $this->panel->placements(array_map(intval(...), $categories->modelKeys()));

        return [
            'scope' => $scope,
            'revision' => (int) Layout::query()->where('user_id', $user->id)->where('scope', $scope)->value('revision'),
            'categories' => $categories->map(static fn (Category $category): array => $category->present($servers[$category->id] ?? []))->values()->all(),
        ];
    }

    /**
     * Stores the category order and server placement of a whole layout.
     *
     * @param  list<array{id: int, servers: list<string>}>  $requested
     *
     * @throws StaleLayout
     */
    public function save(User $user, string $scope, int $revision, array $requested): void
    {
        Layout::query()->firstOrCreate(['user_id' => $user->id, 'scope' => $scope], ['revision' => 0]);

        DB::transaction(function () use ($user, $scope, $revision, $requested): void {
            $layout = Layout::query()->where('user_id', $user->id)->where('scope', $scope)->lockForUpdate()->firstOrFail();
            $next = Revision::after($layout->revision, $revision);

            $ids = array_map(intval(...), Category::of($user->id, $scope)->pluck('id')->all());
            $existing = $this->panel->placements($ids);
            $placeable = $this->panel->placeable($user, $scope, Placement::uuids($requested, $existing));
            $merged = Placement::merge($requested, $existing, $placeable);

            DB::table('ext_dashboard_layout_placements')->whereIn('category_id', $ids)->delete();

            $rows = [];
            foreach ($merged as $position => $category) {
                Category::query()->whereKey($category['id'])->update(['position' => $position]);

                foreach ($category['servers'] as $index => $uuid) {
                    $rows[] = ['category_id' => $category['id'], 'server_id' => $placeable[$uuid], 'position' => $index];
                }
            }

            foreach (array_chunk($rows, 500) as $chunk) {
                DB::table('ext_dashboard_layout_placements')->insert($chunk);
            }

            $layout->update(['revision' => $next]);
        });
    }
}
