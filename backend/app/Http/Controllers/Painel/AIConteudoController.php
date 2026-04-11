<?php

namespace App\Http\Controllers\Painel;

use App\Http\Controllers\Controller;
use App\Models\AIContentGeneration;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AIConteudoController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        // Verificar se o tenant tem plano plus
        /** @var Tenant $tenant */
        $tenant = $request->user()->tenant;
        
        $subscription = $tenant->activeSubscription;
        
        if (!$subscription || !$subscription->isPlus()) {
            return response()->json([
                'message' => 'Disponível apenas no plano Plus',
                'status' => 403,
            ], 403);
        }

        // Validar entrada
        $validated = $request->validate([
            'product_id' => 'required|uuid|exists:products,id',
            'tipo' => 'required|in:post_instagram,story,anuncio_meta',
            'tom' => 'required|in:divertido,profissional,urgente,informativo',
        ]);

        // Verificar limite mensal (100 gerações por mês)
        $countThisMonth = AIContentGeneration::where('tenant_id', $tenant->id)
            ->whereYear('created_at', now()->year)
            ->whereMonth('created_at', now()->month)
            ->count();

        if ($countThisMonth >= 100) {
            return response()->json([
                'message' => 'Limite mensal atingido',
            ], 422);
        }

        // Buscar produto
        $product = Product::where('id', $validated['product_id'])
            ->where('tenant_id', $tenant->id)
            ->firstOrFail();

        // Verificar cache (24h)
        $cacheKey = "ai:{$tenant->id}:{$product->id}:{$validated['tipo']}:{$validated['tom']}";
        
        if (Cache::has($cacheKey)) {
            return response()->json(Cache::get($cacheKey));
        }

        // Gerar conteúdo via OpenAI
        $resultado = $this->generateContent($tenant, $product, $validated['tipo'], $validated['tom']);

        // Salvar registro
        AIContentGeneration::create([
            'tenant_id' => $tenant->id,
            'product_id' => $product->id,
            'tipo' => $validated['tipo'],
            'tom' => $validated['tom'],
            'resultado' => $resultado,
            'created_at' => now(),
        ]);

        // Cachear por 24h
        Cache::put($cacheKey, $resultado, now()->addDay());

        return response()->json($resultado);
    }

    private function generateContent(Tenant $tenant, Product $product, string $tipo, string $tom): array
    {
        $apiKey = config('services.openai.api_key');
        
        if (!$apiKey) {
            throw new \Exception('OpenAI API key not configured');
        }

        // Mapear tipo para descrição
        $tipoDescricao = match($tipo) {
            'post_instagram' => 'um post para Instagram',
            'story' => 'um story para Instagram',
            'anuncio_meta' => 'um anúncio para Facebook/Instagram Ads',
        };

        // Mapear tom para instrução
        $tomInstrucao = match($tom) {
            'divertido' => 'Use linguagem descontraída, emojis e humor leve',
            'profissional' => 'Use linguagem formal, técnica e confiável',
            'urgente' => 'Crie senso de urgência e escassez, use frases imperativas',
            'informativo' => 'Seja claro, educativo e objetivo',
        };

        $systemPrompt = "Você é especialista em marketing para lojistas brasileiros de moda. Responda APENAS em JSON válido com esta estrutura exata: { \"legenda\": \"texto\", \"hashtags\": [\"#tag1\", \"#tag2\"], \"copy_anuncio\": \"texto\", \"cta\": \"texto\" }";
        
        $userPrompt = "Loja: {$tenant->name}\n" .
                     "Produto: {$product->name}\n" .
                     "Preço: R$ " . number_format($product->price / 100, 2, ',', '.') . "\n" .
                     "Descrição: {$product->description}\n\n" .
                     "Crie {$tipoDescricao} com tom {$tom}.\n" .
                     "{$tomInstrucao}.\n\n" .
                     "Para Instagram: legenda envolvente + 5-10 hashtags relevantes.\n" .
                     "Para anúncio Meta: copy_anuncio persuasivo + CTA forte.\n" .
                     "Sempre preencha todos os campos do JSON.";

        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $apiKey,
            'Content-Type' => 'application/json',
        ])->timeout(30)->post('https://api.openai.com/v1/chat/completions', [
            'model' => 'gpt-4o-mini',
            'messages' => [
                ['role' => 'system', 'content' => $systemPrompt],
                ['role' => 'user', 'content' => $userPrompt],
            ],
            'temperature' => 0.7,
            'max_tokens' => 500,
        ]);

        if (!$response->successful()) {
            throw new \Exception('OpenAI API error: ' . $response->body());
        }

        $content = $response->json('choices.0.message.content');
        
        // Remover possíveis markdown code blocks
        $content = preg_replace('/```json\s*|\s*```/', '', $content);
        $content = trim($content);
        
        $resultado = json_decode($content, true);
        
        if (!$resultado || !isset($resultado['legenda'], $resultado['hashtags'], $resultado['copy_anuncio'], $resultado['cta'])) {
            throw new \Exception('Invalid JSON response from OpenAI');
        }

        return $resultado;
    }
}
