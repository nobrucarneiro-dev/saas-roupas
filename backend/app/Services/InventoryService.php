<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    /**
     * Reserva estoque e devolve linhas normalizadas. Deve ser chamado dentro
     * da mesma transação que cria o pedido.
     *
     * @return array<int, array{product: Product, variant: ?ProductVariant, quantity: int, size: ?string, color: ?string}>
     */
    public function reserve(string $tenantId, array $items): array
    {
        if (DB::transactionLevel() < 1) {
            throw new \LogicException('A reserva de estoque exige uma transação ativa.');
        }

        $productIds = collect($items)->pluck('product_id')->unique()->sort()->values();
        /** @var Collection<string, Product> $products */
        $products = Product::query()
            ->where('tenant_id', $tenantId)
            ->where('active', true)
            ->whereIn('id', $productIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        if ($products->count() !== $productIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'Um ou mais produtos não foram encontrados ou estão inativos.',
            ]);
        }

        $variantIds = collect($items)->pluck('variant_id')->filter()->unique()->sort()->values();
        /** @var Collection<string, ProductVariant> $variants */
        $variants = ProductVariant::query()
            ->where('tenant_id', $tenantId)
            ->whereIn('id', $variantIds)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $lines = [];
        $requiredProducts = [];
        $requiredVariants = [];

        foreach ($items as $index => $item) {
            /** @var Product $product */
            $product = $products->get($item['product_id']);
            $quantity = (int) $item['quantity'];
            $variant = null;
            $size = isset($item['size']) ? trim((string) $item['size']) : null;
            $color = isset($item['color']) ? trim((string) $item['color']) : null;

            if ($product->inventory_type === 'variants') {
                $variantId = $item['variant_id'] ?? null;
                $variant = $variantId ? $variants->get($variantId) : null;

                if (! $variant || ! $variant->active || $variant->product_id !== $product->id) {
                    throw ValidationException::withMessages([
                        "items.{$index}.variant_id" => "Selecione uma variação disponível de \"{$product->name}\".",
                    ]);
                }

                $size = $variant->size;
                $color = $variant->color;
                $requiredVariants[$variant->id] = ($requiredVariants[$variant->id] ?? 0) + $quantity;
            } elseif ($product->inventory_type === 'unique' && $quantity !== 1) {
                throw ValidationException::withMessages([
                    "items.{$index}.quantity" => "\"{$product->name}\" é uma peça única e aceita somente uma unidade.",
                ]);
            } elseif (! empty($product->sizes)) {
                if (! $size || ! in_array($size, $product->sizes, true)) {
                    throw ValidationException::withMessages([
                        "items.{$index}.size" => "Selecione um tamanho disponível de \"{$product->name}\".",
                    ]);
                }
            }

            $requiredProducts[$product->id] = ($requiredProducts[$product->id] ?? 0) + $quantity;
            $lines[] = compact('product', 'variant', 'quantity', 'size', 'color');
        }

        foreach ($requiredVariants as $variantId => $quantity) {
            $variant = $variants->get($variantId);
            if (! $variant || $variant->stock < $quantity) {
                $label = collect([$variant?->size, $variant?->color])->filter()->implode(' / ');
                throw ValidationException::withMessages([
                    'items' => 'Estoque insuficiente para a variação '.($label ?: 'selecionada').'.',
                ]);
            }
        }

        foreach ($requiredProducts as $productId => $quantity) {
            $product = $products->get($productId);
            if ($product->stock < $quantity) {
                throw ValidationException::withMessages([
                    'items' => "O produto \"{$product->name}\" não possui estoque suficiente. Disponível: {$product->stock}.",
                ]);
            }
        }

        foreach ($requiredVariants as $variantId => $quantity) {
            $variants->get($variantId)->decrement('stock', $quantity);
        }
        foreach ($requiredProducts as $productId => $quantity) {
            $products->get($productId)->decrement('stock', $quantity);
        }

        return $lines;
    }

    public function release(Order|string $order): bool
    {
        $orderId = $order instanceof Order ? $order->id : $order;

        return DB::transaction(function () use ($orderId) {
            /** @var Order|null $lockedOrder */
            $lockedOrder = Order::query()->whereKey($orderId)->lockForUpdate()->first();
            if (! $lockedOrder || $lockedOrder->inventory_released_at) {
                return false;
            }

            $items = $lockedOrder->items()->get();
            $productQuantities = $items->groupBy('product_id')->map->sum('quantity');
            $variantQuantities = $items->whereNotNull('product_variant_id')
                ->groupBy('product_variant_id')->map->sum('quantity');

            Product::query()->whereIn('id', $productQuantities->keys())->orderBy('id')->lockForUpdate()->get();
            ProductVariant::query()->whereIn('id', $variantQuantities->keys())->orderBy('id')->lockForUpdate()->get();

            foreach ($productQuantities as $productId => $quantity) {
                Product::query()->whereKey($productId)->increment('stock', $quantity);
            }
            foreach ($variantQuantities as $variantId => $quantity) {
                ProductVariant::query()->whereKey($variantId)->increment('stock', $quantity);
            }

            $lockedOrder->update(['inventory_released_at' => now()]);
            return true;
        });
    }
}
