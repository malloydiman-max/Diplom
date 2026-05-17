<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = AdminUser::query()
            ->where('login', trim($data['login']))
            ->where('password', $data['password'])
            ->first();

        if (! $user) {
            return response()->json(['ok' => false, 'id' => null]);
        }

        return response()->json(['ok' => true, 'id' => (int) $user->id]);
    }
}
