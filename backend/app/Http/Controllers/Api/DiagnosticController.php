<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\ConsultRequest;
use App\Models\SiteState;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DiagnosticController extends Controller
{
    public function run(): JsonResponse
    {
        $lines = [];
        $lines[] = 'Диагностика T&L Laravel — '.now()->format('d.m.Y H:i:s');
        $lines[] = '';

        try {
            DB::connection()->getPdo();
            $lines[] = '[✓] Подключение к БД';
        } catch (\Throwable $e) {
            $lines[] = '[✗] Подключение к БД: '.$e->getMessage();
        }

        try {
            $state = SiteState::query()->find(1);
            $profiles = $state ? count($state->profiles ?? []) : 0;
            $lines[] = '[✓] tl_site_state: профилей '.$profiles;
        } catch (\Throwable $e) {
            $lines[] = '[✗] tl_site_state: '.$e->getMessage();
        }

        try {
            $admins = AdminUser::query()->count();
            $lines[] = '[✓] tl_admin_users: записей '.$admins;
        } catch (\Throwable $e) {
            $lines[] = '[✗] tl_admin_users: '.$e->getMessage();
        }

        try {
            $consults = ConsultRequest::query()->count();
            $lines[] = '[✓] tl_consult_requests: заявок '.$consults;
        } catch (\Throwable $e) {
            $lines[] = '[✗] tl_consult_requests: '.$e->getMessage();
        }

        return response()->json([
            'ok' => true,
            'report' => implode("\n", $lines),
        ]);
    }
}
