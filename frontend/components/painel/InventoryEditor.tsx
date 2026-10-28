'use client';

import type { ProductVariant, ProdutoForm } from '@/types';

const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XGG', 'Único'];

interface Props {
  value: Pick<ProdutoForm, 'inventory_type' | 'sizes' | 'stock' | 'variants'>;
  error?: string;
  onChange: <K extends 'inventory_type' | 'sizes' | 'stock' | 'variants'>(
    field: K,
    value: ProdutoForm[K],
  ) => void;
}

const modes = [
  { id: 'simple' as const, title: 'Estoque simples', description: 'Uma quantidade total para o produto.' },
  { id: 'variants' as const, title: 'Tamanho e cor', description: 'Controle cada combinação separadamente.' },
  { id: 'unique' as const, title: 'Peça única', description: 'Somente uma unidade disponível.' },
];

export default function InventoryEditor({ value, error, onChange }: Props) {
  function selectMode(mode: ProdutoForm['inventory_type']) {
    onChange('inventory_type', mode);
    if (mode === 'unique') {
      onChange('sizes', []);
      onChange('variants', []);
      onChange('stock', 1);
    } else if (mode === 'variants') {
      const initial = value.variants.length > 0
        ? value.variants
        : value.sizes.map((size) => ({ size, color: null, stock: 0 }));
      onChange('variants', initial.length > 0 ? initial : [{ size: null, color: null, stock: 0 }]);
    } else {
      onChange('variants', []);
    }
  }

  function updateVariant(index: number, patch: Partial<ProductVariant>) {
    onChange('variants', value.variants.map((variant, current) =>
      current === index ? { ...variant, ...patch } : variant));
  }

  const totalVariants = value.variants.reduce((total, variant) => total + Number(variant.stock || 0), 0);

  return (
    <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-700">Estoque e variações</h2>
        <p className="mt-1 text-xs text-gray-500">Escolha como as unidades deste produto serão controladas.</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => selectMode(mode.id)}
            className={`rounded-xl border p-3 text-left transition ${value.inventory_type === mode.id
              ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500'
              : 'border-gray-200 hover:border-indigo-300'}`}
          >
            <span className="block text-sm font-semibold text-gray-800">{mode.title}</span>
            <span className="mt-1 block text-xs leading-4 text-gray-500">{mode.description}</span>
          </button>
        ))}
      </div>

      {value.inventory_type === 'simple' && (
        <div className="space-y-5 border-t border-gray-100 pt-5">
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Tamanhos disponíveis <span className="font-normal text-gray-400">(opcional)</span></p>
            <div className="flex flex-wrap gap-2">
              {TAMANHOS.map((size) => {
                const selected = value.sizes.includes(size);
                return (
                  <button key={size} type="button" onClick={() => onChange('sizes', selected ? value.sizes.filter((item) => item !== size) : [...value.sizes, size])}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-300 text-gray-700 hover:border-indigo-400'}`}>
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
          <StockInput value={value.stock} onChange={(stock) => onChange('stock', stock)} />
        </div>
      )}

      {value.inventory_type === 'unique' && (
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div>
            <p className="text-sm font-semibold text-amber-900">Disponibilidade da peça</p>
            <p className="mt-0.5 text-xs text-amber-700">Ao vender, o produto ficará automaticamente esgotado.</p>
          </div>
          <button type="button" onClick={() => onChange('stock', value.stock > 0 ? 0 : 1)}
            className={`rounded-full px-4 py-2 text-xs font-bold ${value.stock > 0 ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
            {value.stock > 0 ? 'Disponível' : 'Esgotada'}
          </button>
        </div>
      )}

      {value.inventory_type === 'variants' && (
        <div className="space-y-3 border-t border-gray-100 pt-5">
          <div className="grid grid-cols-[1fr_1fr_84px_36px] gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
            <span>Tamanho</span><span>Cor</span><span>Estoque</span><span />
          </div>
          {value.variants.map((variant, index) => (
            <div key={variant.id ?? index} className="grid grid-cols-[1fr_1fr_84px_36px] gap-2">
              <input value={variant.size ?? ''} onChange={(event) => updateVariant(index, { size: event.target.value || null })} placeholder="Ex: M"
                className="min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
              <input value={variant.color ?? ''} onChange={(event) => updateVariant(index, { color: event.target.value || null })} placeholder="Ex: Preta"
                className="min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
              <input type="number" min="0" step="1" value={variant.stock || ''} onChange={(event) => updateVariant(index, { stock: Math.max(0, parseInt(event.target.value) || 0) })} placeholder="0"
                className="min-w-0 rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
              <button type="button" aria-label="Remover variação" disabled={value.variants.length === 1}
                onClick={() => onChange('variants', value.variants.filter((_, current) => current !== index))}
                className="rounded-lg text-lg text-gray-400 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-30">×</button>
            </div>
          ))}
          <div className="flex items-center justify-between pt-1">
            <button type="button" onClick={() => onChange('variants', [...value.variants, { size: null, color: null, stock: 0 }])}
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">+ Adicionar variação</button>
            <span className="text-xs font-medium text-gray-500">Total: {totalVariants} un.</span>
          </div>
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </section>
  );
}

function StockInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="max-w-[180px] space-y-1.5">
      <label htmlFor="stock" className="block text-sm font-medium text-gray-700">Estoque total (un.)</label>
      <input id="stock" type="number" min="0" step="1" value={value || ''} onChange={(event) => onChange(Math.max(0, parseInt(event.target.value) || 0))} placeholder="0"
        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
    </div>
  );
}
