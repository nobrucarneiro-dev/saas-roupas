<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Painel\UpdateLojaRequest;
use App\Http\Resources\TenantResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\ImageManager;

class LojaController extends Controller
{
    private const QUALITY_WEBP = 85;

    public function show(Request $request): JsonResponse
    {
        $request->user()->loadMissing('tenant.activeSubscription');
        $tenant = $request->user()->tenant;

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Dados da loja carregados com sucesso.',
            'status'  => 200,
        ]);
    }

    public function update(UpdateLojaRequest $request): JsonResponse
    {
        $tenant = $request->user()->tenant;
        $dados = $request->only([
            'name', 'whatsapp', 'instagram', 'business_segment', 'shipping_origin_cep',
            'shipping_pickup_enabled', 'shipping_pickup_address',
            'shipping_local_enabled', 'shipping_local_fee',
            'shipping_arrange_enabled', 'shipping_national_enabled',
        ]);

        if ($request->hasFile('logo')) {
            if (! empty($tenant->logo)) {
                $this->deletarArquivoR2($tenant->logo);
            }

            $dados['logo'] = $this->uploadLogo($request, $tenant->slug);
        }

        $tenant->update($dados);
        $tenant->load(['activeSubscription']);

        return response()->json([
            'data'    => TenantResource::make($tenant),
            'message' => 'Dados da loja atualizados com sucesso.',
            'status'  => 200,
        ]);
    }

    private function uploadLogo(UpdateLojaRequest $request, string $tenantSlug): string
    {
        $uuid = Str::uuid()->toString();
        $path = "tenants/{$tenantSlug}/logo/{$uuid}.webp";

        $manager = new ImageManager(new Driver());
        $imagem = $manager->read($request->file('logo')->getRealPath());
        $webpData = $imagem->toWebp(self::QUALITY_WEBP);

        Storage::disk('r2')->put($path, $webpData->toString(), 'public');

        return Storage::disk('r2')->url($path);
    }

    private function deletarArquivoR2(string $url): void
    {
        $baseUrl = rtrim(config('filesystems.disks.r2.url', ''), '/');

        if (! $baseUrl || ! str_starts_with($url, $baseUrl)) {
            return;
        }

        $path = ltrim(substr($url, strlen($baseUrl)), '/');

        if ($path === '') {
            return;
        }

        Storage::disk('r2')->delete($path);
    }
}
