<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\ConsultRequestController;
use App\Http\Controllers\Api\DiagnosticController;
use App\Http\Controllers\Api\SiteStateController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['ok' => true, 'service' => 'T&L Laravel API']));

Route::get('/site-state', [SiteStateController::class, 'show']);
Route::put('/site-state', [SiteStateController::class, 'update']);

Route::post('/admin/login', [AdminAuthController::class, 'login']);
Route::get('/admin/users', [AdminUserController::class, 'index']);
Route::post('/admin/users', [AdminUserController::class, 'store']);
Route::put('/admin/users/{id}', [AdminUserController::class, 'update']);
Route::delete('/admin/users/{id}', [AdminUserController::class, 'destroy']);

Route::post('/consult', [ConsultRequestController::class, 'store']);

Route::get('/diagnostics', [DiagnosticController::class, 'run']);
