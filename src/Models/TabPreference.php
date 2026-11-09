<?php

declare(strict_types=1);

namespace DashboardLayout\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $user_id
 * @property list<string> $order
 * @property list<string> $hidden
 */
final class TabPreference extends Model
{
    protected $table = 'ext_dashboard_layout_tabs';

    protected $fillable = ['user_id', 'order', 'hidden'];

    protected function casts(): array
    {
        return ['order' => 'array', 'hidden' => 'array'];
    }
}
