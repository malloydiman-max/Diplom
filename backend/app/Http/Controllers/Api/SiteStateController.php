<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiteStateController extends Controller
{
    public function show(): JsonResponse
    {
        $row = SiteState::query()->find(1);

        if (! $row) {
            $row = SiteState::query()->create([
                'id' => 1,
                'profiles' => [],
                'carousel_urls' => [],
            ]);
        }

        return response()->json([
            'profiles' => $row->profiles ?? [],
            'carousel_urls' => $row->carousel_urls ?? [],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'profiles' => ['nullable', 'array'],
            'carousel_urls' => ['nullable', 'array'],
        ]);

        $row = SiteState::query()->firstOrCreate(
            ['id' => 1],
            ['profiles' => [], 'carousel_urls' => []]
        );

        $row->profiles = $data['profiles'] ?? [];
        $row->carousel_urls = $data['carousel_urls'] ?? [];
        $row->save();

        return response()->json(['ok' => true]);
    }
}
