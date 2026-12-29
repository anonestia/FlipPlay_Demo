<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('title')->unique();
            $table->string('type')->nullable(); // e.g., movie, game
            $table->string('genre');
            $table->float('rating')->default(0);
            $table->boolean('is_available')->default(true);
            // Optional subtype fields from Movie & Game classes:
            $table->integer('duration_minutes')->nullable();
            $table->string('director')->nullable();
            $table->string('platform')->nullable();
            $table->string('developer')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
