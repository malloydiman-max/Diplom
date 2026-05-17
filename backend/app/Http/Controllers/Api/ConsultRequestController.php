<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ConsultRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConsultRequestController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'source' => ['nullable', 'string'],
            'name' => ['required', 'string'],
            'phone' => ['required', 'string'],
            'message' => ['nullable', 'string'],
            'specialist_id' => ['nullable', 'string'],
            'specialist_fio' => ['nullable', 'string'],
            'specialist_email' => ['nullable', 'string'],
            'service_title' => ['nullable', 'string'],
        ]);

        $name = trim($data['name']);
        $phone = trim($data['phone']);
        if ($name === '' || $phone === '') {
            return response()->json(['ok' => false, 'message' => 'Имя и телефон обязательны']);
        }

        $source = ($data['source'] ?? '') === 'services' ? 'services' : 'index';

        ConsultRequest::query()->create([
            'source' => $source,
            'name' => $name,
            'phone' => $phone,
            'message' => trim($data['message'] ?? ''),
            'specialist_id' => trim($data['specialist_id'] ?? ''),
            'specialist_fio' => trim($data['specialist_fio'] ?? ''),
            'specialist_email' => trim($data['specialist_email'] ?? ''),
            'service_title' => trim($data['service_title'] ?? ''),
        ]);

        return response()->json(['ok' => true]);
    }
}
