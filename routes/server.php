<?php

declare(strict_types=1);

use DashboardLayout\Http\Controllers\BackgroundController;
use Illuminate\Support\Facades\Route;

Route::get('/background', [BackgroundController::class, 'show']);
Route::put('/background', [BackgroundController::class, 'update'])->middleware('throttle:20,1');
Route::delete('/background', [BackgroundController::class, 'destroy']);
