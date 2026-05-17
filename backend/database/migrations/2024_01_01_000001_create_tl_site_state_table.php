<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tl_site_state', function (Blueprint $table) {
            $table->unsignedSmallInteger('id')->primary();
            $table->json('profiles');
            $table->json('carousel_urls');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tl_site_state');
    }
};
