<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row per user and dashboard scope; the revision catches saves from a stale tab.
        Schema::create('ext_dashboard_layout_layouts', function (Blueprint $table): void {
            $table->increments('id');
            $table->unsignedInteger('user_id');
            $table->string('scope', 8);
            $table->unsignedInteger('revision')->default(0);
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->unique(['user_id', 'scope']);
        });

        Schema::create('ext_dashboard_layout_categories', function (Blueprint $table): void {
            $table->increments('id');
            $table->unsignedInteger('user_id');
            $table->string('scope', 8);
            $table->string('name', 64);
            $table->string('color', 16)->default('grey');
            $table->string('icon', 64)->default('folder');
            $table->boolean('collapsed')->default(false);
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->index(['user_id', 'scope']);
        });

        Schema::create('ext_dashboard_layout_placements', function (Blueprint $table): void {
            $table->increments('id');
            $table->unsignedInteger('category_id');
            $table->unsignedInteger('server_id');
            $table->unsignedInteger('position')->default(0);

            $table->foreign('category_id')->references('id')->on('ext_dashboard_layout_categories')->cascadeOnDelete();
            $table->foreign('server_id')->references('id')->on('servers')->cascadeOnDelete();
            $table->unique(['category_id', 'server_id']);
        });

        Schema::create('ext_dashboard_layout_tabs', function (Blueprint $table): void {
            $table->increments('id');
            $table->unsignedInteger('user_id')->unique();
            $table->json('order');
            $table->json('hidden');
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::create('ext_dashboard_layout_backgrounds', function (Blueprint $table): void {
            $table->increments('id');
            $table->unsignedInteger('user_id');
            $table->unsignedInteger('server_id');
            $table->text('url');
            $table->string('dim', 8)->default('medium');
            $table->timestamps();

            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('server_id')->references('id')->on('servers')->cascadeOnDelete();
            $table->unique(['user_id', 'server_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ext_dashboard_layout_backgrounds');
        Schema::dropIfExists('ext_dashboard_layout_tabs');
        Schema::dropIfExists('ext_dashboard_layout_placements');
        Schema::dropIfExists('ext_dashboard_layout_categories');
        Schema::dropIfExists('ext_dashboard_layout_layouts');
    }
};
