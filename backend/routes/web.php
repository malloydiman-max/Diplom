<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => 'T&L Laravel API',
        'docs' => 'См. LARAVEL_SETUP.md в корне сайта',
        'api_prefix' => '/api',
    ]);
});
