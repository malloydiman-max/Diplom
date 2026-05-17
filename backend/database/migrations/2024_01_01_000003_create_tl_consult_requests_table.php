<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tl_consult_requests', function (Blueprint $table) {
            $table->id();
            $table->string('source')->default('index');
            $table->string('name');
            $table->string('phone');
            $table->text('message')->default('');
            $table->string('specialist_id')->default('');
            $table->string('specialist_fio')->default('');
            $table->string('specialist_email')->default('');
            $table->string('service_title')->default('');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tl_consult_requests');
    }
};
