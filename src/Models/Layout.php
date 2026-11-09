<?php

declare(strict_types=1);

namespace DashboardLayout\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $user_id
 * @property string $scope
 * @property int $revision
 */
final class Layout extends Model
{
    protected $table = 'ext_dashboard_layout_layouts';

    protected $fillable = ['user_id', 'scope', 'revision'];

    protected function casts(): array
    {
        return ['revision' => 'integer'];
    }
}
