<?php

namespace App\Http\Controllers;

use App\Models\TrackedLink;
use Illuminate\Http\JsonResponse;

class TrackedLinkController extends Controller
{
    public function show(string $code): JsonResponse
    {
        $link = TrackedLink::with(['tenant', 'product'])->where('code', $code)->firstOrFail();
        $link->increment('clicks');
        $path = $link->product
            ? "/{$link->tenant->slug}/produtos/{$link->product->slug}"
            : "/{$link->tenant->slug}";
        $source = $link->campaign ? "{$link->source}.{$link->campaign}" : $link->source;

        return response()->json([
            'data' => ['target_url' => $path.'?src='.urlencode($source)],
            'message' => 'Link encontrado.',
            'status' => 200,
        ]);
    }
}
