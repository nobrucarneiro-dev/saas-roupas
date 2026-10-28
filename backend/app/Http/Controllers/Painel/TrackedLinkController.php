<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\TrackedLink;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TrackedLinkController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['nullable', 'uuid'],
            'source' => ['required', 'string', 'max:50', 'regex:/^[a-zA-Z0-9_.-]+$/'],
            'campaign' => ['nullable', 'string', 'max:80'],
        ]);
        $tenantId = $request->user()->tenant_id;
        $product = isset($data['product_id'])
            ? Product::where('tenant_id', $tenantId)->findOrFail($data['product_id'])
            : null;
        $source = strtolower($data['source']);
        $campaign = isset($data['campaign']) ? Str::slug($data['campaign'], '_') : null;

        $link = TrackedLink::firstOrCreate([
            'tenant_id' => $tenantId,
            'product_id' => $product?->id,
            'source' => $source,
            'campaign' => $campaign,
        ], ['code' => $this->uniqueCode()]);

        return response()->json([
            'data' => [
                'id' => $link->id,
                'code' => $link->code,
                'source' => $link->source,
                'campaign' => $link->campaign,
                'clicks' => $link->clicks,
            ],
            'message' => 'Link rastreável criado.',
            'status' => 201,
        ], 201);
    }

    private function uniqueCode(): string
    {
        do {
            $code = Str::lower(Str::random(8));
        } while (TrackedLink::where('code', $code)->exists());
        return $code;
    }
}
