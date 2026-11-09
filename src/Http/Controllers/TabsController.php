<?php

declare(strict_types=1);

namespace DashboardLayout\Http\Controllers;

use DashboardLayout\Models\TabPreference;
use DashboardLayout\Support\Tabs;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class TabsController
{
    public function show(Request $request): JsonResponse
    {
        $tabs = TabPreference::query()->where('user_id', $request->user()->id)->first();

        return new JsonResponse(['order' => $tabs?->order ?? [], 'hidden' => $tabs?->hidden ?? []]);
    }

    /** Stores the order and hidden set of the server navigation; two empty lists are the default. */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order' => ['present', 'array', 'max:'.Tabs::MAX],
            'order.*' => ['required', 'string', 'max:191'],
            'hidden' => ['present', 'array', 'max:'.Tabs::MAX],
            'hidden.*' => ['required', 'string', 'max:191'],
        ]);

        $tabs = Tabs::clean(array_values($data['order']), array_values($data['hidden']));
        TabPreference::query()->updateOrCreate(['user_id' => $request->user()->id], $tabs);

        return new JsonResponse($tabs);
    }
}
