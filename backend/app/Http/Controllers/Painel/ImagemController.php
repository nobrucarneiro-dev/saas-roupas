<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class ImagemController extends Controller
{
    private const MAX_IMAGENS   = 5;
    private const MAX_TAMANHO   = 2048; // KB
    private const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'];
    private const QUALITY_WEBP  = 85;

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'imagem'            => ['required', 'file', 'max:' . self::MAX_TAMANHO, 'mimetypes:' . implode(',', self::TIPOS_ACEITOS)],
            'produto_images'    => ['nullable', 'array'],
        ], [
            'imagem.required'   => 'Nenhum arquivo enviado.',
            'imagem.file'       => 'O campo deve ser um arquivo.',
            'imagem.max'        => 'A imagem não pode ter mais de 2 MB.',
            'imagem.mimetypes'  => 'Tipo de arquivo não permitido. Use JPG, PNG ou WebP.',
        ]);

        $user = $request->user();
        $user->loadMissing('tenant');
        $tenant = $user->tenant;

        $imagensExistentes = $request->input('produto_images', []);

        if (count($imagensExistentes) >= self::MAX_IMAGENS) {
            return response()->json([
                'data'    => null,
                'message' => 'Máximo de ' . self::MAX_IMAGENS . ' imagens por produto atingido.',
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
