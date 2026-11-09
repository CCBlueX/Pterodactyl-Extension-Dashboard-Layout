<?php

declare(strict_types=1);

namespace DashboardLayout\Http\Controllers;

use DashboardLayout\Models\Background;
use DashboardLayout\Settings;
use DashboardLayout\Support\BackgroundUrl;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Pterodactyl\Models\Server;

final class BackgroundController
{
    public function __construct(private readonly Settings $settings) {}

    public function show(Request $request, Server $server): JsonResponse
    {
        return $this->present($request, $server);
    }

    public function update(Request $request, Server $server): JsonResponse
    {
        abort_unless($this->settings->backgrounds(), 403, 'Server backgrounds are turned off.');

        $data = $request->validate([
            'url' => ['required', 'string', 'max:'.BackgroundUrl::MAX_LENGTH],
            'dim' => ['required', 'string', Rule::in(Background::DIMS)],
        ]);
        $problem = BackgroundUrl::problem($data['url']);
        abort_if($problem !== null, 422, $problem ?? '');

        Background::query()->updateOrCreate(['user_id' => $request->user()->id, 'server_id' => $server->id], $data);

        return $this->present($request, $server);
    }

    public function destroy(Request $request, Server $server): JsonResponse
    {
        Background::query()->where('user_id', $request->user()->id)->where('server_id', $server->id)->delete();

        return $this->present($request, $server);
    }

    private function present(Request $request, Server $server): JsonResponse
    {
        $enabled = $this->settings->backgrounds();
        $background = $enabled ? Background::query()->where('user_id', $request->user()->id)->where('server_id', $server->id)->first() : null;

        return new JsonResponse(['enabled' => $enabled, 'url' => $background?->url, 'dim' => $background->dim ?? 'medium']);
    }
}
