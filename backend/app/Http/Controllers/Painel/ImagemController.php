<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class ImagemController extends Controller
{
    private const LIMITE_BASICO = 20;
    private const LIMITE_PLUS   = 50;
    private const MAX_TAMANHO   = 2048; // KB
    private const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'];
    private const QUALITY_WEBP  = 85;

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'imagem' => ['required', 'file', 'max:' . self::MAX_TAMANHO, 'mimetypes:' . implode(',', self::TIPOS_ACEITOS)],
        ], [
            'imagem.required'  => 'Nenhum arquivo enviado.',
            'imagem.file'      => 'O campo deve ser um arquivo.',
            'imagem.max'       => 'A imagem não pode ter mais de 2 MB.',
            'imagem.mimetypes' => 'Tipo de arquivo não permitido. Use JPG, PNG ou WebP.',
        ]);

        $user = $request->user();
        $user->loadMissing('tenant.subscription');
        $tenant = $user->tenant;

        $limite = $tenant->isPlanPlus() ? self::LIMITE_PLUS : self::LIMITE_BASICO;

        // Contar total de imagens em todos os produtos do tenant (limite por catálogo)
        $totalImagens = Product::where('tenant_id', $tenant->id)
            ->whereNotNull('images')
            ->get(['images'])
            ->sum(fn ($p) => count($p->images ?? []));

        if ($totalImagens >= $limite) {
            return response()->json([
                'data'    => null,
                'message' => "Limite de {$limite} imagens do catálogo atingido para o seu plano.",
                'status'  => 422,
            ], 422);
        }

        $arquivo = $request->file('imagem');
        $uuid    = Str::uuid()->toString();
        $path    = "tenants/{$tenant->slug}/produtos/{$uuid}.webp";

        $manager  = new ImageManager(new Driver());
        $imagem   = $manager->read($arquivo->getRealPath());
        $webpData = $imagem->toWebp(self::QUALITY_WEBP);

        Storage::disk('r2')->put($path, $webpData->toString(), 'public');

        $url = Storage::disk('r2')->url($path);

        return response()->json([
            'data'    => ['url' => $url],
            'message' => 'Imagem enviada com sucesso.',
            'status'  => 201,
        ], 201);
    }
}
