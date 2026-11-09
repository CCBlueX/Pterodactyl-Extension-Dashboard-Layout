<?php

declare(strict_types=1);

namespace DashboardLayout\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $user_id
 * @property int $server_id
 * @property string $url
 * @property string $dim
 */
final class Background extends Model
{
    public const array DIMS = ['light', 'medium', 'strong'];

    protected $table = 'ext_dashboard_layout_backgrounds';

    protected $fillable = ['user_id', 'server_id', 'url', 'dim'];
}
