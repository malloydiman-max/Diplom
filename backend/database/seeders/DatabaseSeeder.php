<?php

namespace Database\Seeders;

use App\Models\AdminUser;
use App\Models\SiteState;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        SiteState::query()->firstOrCreate(
            ['id' => 1],
            ['profiles' => [], 'carousel_urls' => []]
        );

        if (AdminUser::query()->count() === 0) {
            AdminUser::query()->create([
                'login' => 'admin',
                'password' => 'tl2026',
            ]);
        }
    }
}
