<?php

declare(strict_types=1);

namespace DashboardLayout\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $user_id
 * @property string $scope
 * @property string $name
 * @property string $color
 * @property string $icon
 * @property bool $collapsed
 * @property int $position
 */
final class Category extends Model
{
    public const array COLORS = ['grey', 'primary', 'green', 'orange', 'red', 'cyan', 'yellow', 'contrast'];

    public const int MAX = 50;

    protected $table = 'ext_dashboard_layout_categories';

    protected $fillable = ['user_id', 'scope', 'name', 'color', 'icon', 'collapsed', 'position'];

    protected function casts(): array
    {
        return ['collapsed' => 'boolean', 'position' => 'integer'];
    }

    /** The user's categories of a scope, in their order. */
    public static function of(int $userId, string $scope): Builder
    {
        return self::query()->where('user_id', $userId)->where('scope', $scope)->orderBy('position')->orderBy('id');
    }

    /**
     * @param  list<string>  $servers
     * @return array<string, mixed>
     */
    public function present(array $servers): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            // A colour this version does not know (written by a newer one) shows as grey.
            'color' => in_array($this->color, self::COLORS, true) ? $this->color : 'grey',
            'icon' => $this->icon,
            'collapsed' => $this->collapsed,
            'servers' => $servers,
        ];
    }
}
