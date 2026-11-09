<?php

declare(strict_types=1);

namespace DashboardLayout\Http\Controllers;

use DashboardLayout\Layouts;
use DashboardLayout\Models\Category;
use DashboardLayout\Support\StaleLayout;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class LayoutController
{
    public function __construct(private readonly Layouts $layouts) {}

    public function show(Request $request): JsonResponse
    {
        return new JsonResponse($this->layouts->present($request->user(), $this->scope($request, $request->query('scope'))));
    }

    /** Stores the category order and the servers in each category; the revision catches stale tabs. */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'scope' => ['required', 'string'],
            'revision' => ['required', 'integer', 'min:0'],
            'categories' => ['present', 'array', 'max:'.Category::MAX],
            'categories.*.id' => ['required', 'integer'],
            'categories.*.servers' => ['present', 'array', 'max:5000'],
            'categories.*.servers.*' => ['required', 'string', 'max:36'],
        ]);
        $scope = $this->scope($request, $data['scope']);

        $categories = array_map(static fn (array $category): array => [
            'id' => (int) $category['id'],
            'servers' => array_values(array_map(strval(...), $category['servers'])),
        ], array_values($data['categories']));

        try {
            $this->layouts->save($request->user(), $scope, (int) $data['revision'], $categories);
        } catch (StaleLayout) {
            abort(409, 'The layout changed in another tab.');
        }

        return new JsonResponse($this->layouts->present($request->user(), $scope));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['scope' => ['required', 'string'], ...$this->rules(true)]);
        $scope = $this->scope($request, $data['scope']);
        $user = $request->user();

        abort_if(Category::of($user->id, $scope)->count() >= Category::MAX, 422, 'You can have up to '.Category::MAX.' categories.');

        Category::query()->create([
            'user_id' => $user->id,
            'scope' => $scope,
            'name' => $data['name'],
            'color' => $data['color'],
            'icon' => $data['icon'],
            'position' => ((int) Category::of($user->id, $scope)->max('position')) + 1,
        ]);

        return new JsonResponse($this->layouts->present($user, $scope), 201);
    }

    /** Renames, recolours or collapses a category; the layout revision stays, as saves never carry these. */
    public function patch(Request $request, int $id): JsonResponse
    {
        $category = $this->category($request, $id);
        $category->update($request->validate([...$this->rules(false), 'collapsed' => ['sometimes', 'boolean']]));

        return new JsonResponse($this->layouts->present($request->user(), $category->scope));
    }

    /** Deletes a category; its servers go back to the uncategorised group. */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $category = $this->category($request, $id);
        $category->delete();

        return new JsonResponse($this->layouts->present($request->user(), $category->scope));
    }

    /** @return array<string, list<mixed>> */
    private function rules(bool $required): array
    {
        $presence = $required ? 'required' : 'sometimes';

        return [
            'name' => [$presence, 'string', 'min:1', 'max:64'],
            'color' => [$presence, 'string', Rule::in(Category::COLORS)],
            'icon' => [$presence, 'string', 'max:64', 'regex:/^[a-z0-9-]+$/'],
        ];
    }

    private function category(Request $request, int $id): Category
    {
        /** @var Category */
        return Category::query()->where('user_id', $request->user()->id)->findOrFail($id);
    }

    /** The dashboard scope; only root admins have one for other users' servers. */
    private function scope(Request $request, mixed $scope): string
    {
        $scope ??= 'mine';
        abort_unless(in_array($scope, ['mine', 'others'], true), 422, 'Unknown dashboard scope.');
        abort_if($scope === 'others' && ! $request->user()->root_admin, 403, 'Only administrators have a layout for other users\' servers.');

        return $scope;
    }
}
