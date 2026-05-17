<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function index(): JsonResponse
    {
        $rows = AdminUser::query()
            ->orderBy('id')
            ->get(['id', 'login', 'password']);

        return response()->json($rows);
    }

    public function store(Request $request): JsonResponse
    {
        $actingId = (int) $request->input('acting_user_id', 0);
        if ($actingId !== 1) {
            return $this->fail('Создавать учётные записи может только главный администратор (id = 1).');
        }

        $data = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $login = trim($data['login']);
        if ($login === '') {
            return $this->fail('Пустой логин');
        }

        try {
            AdminUser::query()->create([
                'login' => $login,
                'password' => $data['password'],
            ]);
        } catch (\Throwable $e) {
            return $this->fail($e->getMessage());
        }

        return response()->json(['ok' => true]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $actingId = (int) $request->input('acting_user_id', 0);
        if ($actingId < 1) {
            return $this->fail('Не удалось определить учётную запись. Войдите в систему заново.');
        }

        $data = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['nullable', 'string'],
        ]);

        $user = AdminUser::query()->find($id);
        if (! $user) {
            return $this->fail('Администратор не найден');
        }

        if ($id === 1 && $actingId !== 1) {
            return $this->fail('Главного администратора может менять только он сам (вход под id = 1).');
        }

        $login = trim($data['login']);
        if ($login === '') {
            return $this->fail('Пустой логин');
        }

        $user->login = $login;

        if ($actingId === 1) {
            $password = $data['password'] ?? '';
            if ($password === '') {
                return $this->fail('Пустой пароль');
            }
            $user->password = $password;
        }

        $user->save();

        return response()->json(['ok' => true]);
    }

    public function destroy(int $id): JsonResponse
    {
        if ($id === 1) {
            return $this->fail('Главного администратора (id = 1) удалить нельзя.');
        }

        if (AdminUser::query()->count() <= 1) {
            return $this->fail('Нельзя удалить последнего администратора.');
        }

        $user = AdminUser::query()->find($id);
        if (! $user) {
            return $this->fail('Администратор не найден');
        }

        $user->delete();

        return response()->json(['ok' => true]);
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['ok' => false, 'error' => ['message' => $message]]);
    }
}
