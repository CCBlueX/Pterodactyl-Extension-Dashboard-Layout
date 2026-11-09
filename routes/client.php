<?php

declare(strict_types=1);

use DashboardLayout\Http\Controllers\LayoutController;
use DashboardLayout\Http\Controllers\TabsController;
use Illuminate\Support\Facades\Route;

Route::get('/layout', [LayoutController::class, 'show']);
Route::put('/layout', [LayoutController::class, 'update']);
Route::post('/categories', [LayoutController::class, 'store']);
Route::patch('/categories/{id}', [LayoutController::class, 'patch'])->whereNumber('id');
Route::delete('/categories/{id}', [LayoutController::class, 'destroy'])->whereNumber('id');

Route::get('/tabs', [TabsController::class, 'show']);
Route::put('/tabs', [TabsController::class, 'update']);
