'use client';

import type { BusinessSegment, ProdutoForm } from '@/types';

interface Props {
  segment: BusinessSegment;
  value: ProdutoForm;
  onChange: (field: keyof ProdutoForm, value: ProdutoForm[keyof ProdutoForm]) => void;
}

const SEGMENT_LABELS: Record<BusinessSegment, string> = {
  fashion: 'Moda',
  crafts: 'Artesanato',
  auto_parts: 'Autopeças',
  beauty: 'Cosméticos e perfumes',
};

function Field({ label, value, placeholder, onChange, type = 'text' }: {
  label: string;
  value: string | number;
  placeholder?: string;
  type?: 'text' | 'number';
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1.5 text-sm font-medium text-gray-700">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
      />
    </label>
  );
}

export default function ProductProfileFields({ segment, value, onChange }: Props) {
  const attribute = (key: string) => value.attributes[key] ?? '';
  const setAttribute = (key: string, next: string) => onChange('attributes', {
    ...value.attributes,
    [key]: next,
  });

  return (
    <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-700">Identificação e perfil</h2>
        <p className="mt-1 text-xs text-gray-500">Campos adaptados para {SEGMENT_LABELS[segment].toLowerCase()}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Categoria" value={value.category} placeholder="Ex: Camisetas, Decoração, Faróis" onChange={(next) => onChange('category', next)} />
        <Field label="SKU / código interno" value={value.sku} placeholder="Ex: CAM-001" onChange={(next) => onChange('sku', next)} />
        <Field label="Código de barras" value={value.barcode} placeholder="Digite ou escaneie" onChange={(next) => onChange('barcode', next)} />

        {segment === 'fashion' && (
          <>
            <Field label="Público" value={attribute('gender')} placeholder="Feminino, masculino, unissex..." onChange={(next) => setAttribute('gender', next)} />
            <Field label="Material" value={attribute('material')} placeholder="Algodão, viscose..." onChange={(next) => setAttribute('material', next)} />
            <Field label="Modelagem" value={attribute('fit')} placeholder="Regular, oversized..." onChange={(next) => setAttribute('fit', next)} />
          </>
        )}

        {segment === 'crafts' && (
          <>
            <Field label="Material" value={attribute('material')} placeholder="Madeira, cerâmica, tecido..." onChange={(next) => setAttribute('material', next)} />
            <Field label="Opções de personalização" value={attribute('personalization_options')} placeholder="Nome, frase, cor..." onChange={(next) => setAttribute('personalization_options', next)} />
          </>
        )}

        {segment === 'auto_parts' && (
          <>
            <Field label="Marca da peça" value={attribute('brand')} placeholder="Ex: Arteb" onChange={(next) => setAttribute('brand', next)} />
            <Field label="Código da peça" value={attribute('part_number')} placeholder="Referência do fabricante" onChange={(next) => setAttribute('part_number', next)} />
            <Field label="Marca do veículo" value={attribute('vehicle_make')} placeholder="Ex: Chevrolet" onChange={(next) => setAttribute('vehicle_make', next)} />
            <Field label="Modelo do veículo" value={attribute('vehicle_model')} placeholder="Ex: Onix" onChange={(next) => setAttribute('vehicle_model', next)} />
            <Field label="Ano inicial" type="number" value={attribute('year_start')} placeholder="2019" onChange={(next) => setAttribute('year_start', next)} />
            <Field label="Ano final" type="number" value={attribute('year_end')} placeholder="2024" onChange={(next) => setAttribute('year_end', next)} />
            <Field label="Lado / posição" value={attribute('side')} placeholder="Direito, esquerdo, dianteiro..." onChange={(next) => setAttribute('side', next)} />
          </>
        )}

        {segment === 'beauty' && (
          <>
            <Field label="Marca" value={attribute('brand')} placeholder="Ex: Natura" onChange={(next) => setAttribute('brand', next)} />
            <Field label="Tipo de produto" value={attribute('product_type')} placeholder="Perfume, hidratante, maquiagem..." onChange={(next) => setAttribute('product_type', next)} />
            <Field label="Família olfativa" value={attribute('fragrance_family')} placeholder="Floral, amadeirado, cítrico..." onChange={(next) => setAttribute('fragrance_family', next)} />
            <Field label="Concentração" value={attribute('concentration')} placeholder="Parfum, EDP, EDT..." onChange={(next) => setAttribute('concentration', next)} />
            <Field label="Volume (ml)" type="number" value={attribute('volume_ml')} placeholder="100" onChange={(next) => setAttribute('volume_ml', next)} />
            <Field label="Público" value={attribute('target_audience')} placeholder="Feminino, masculino, unissex..." onChange={(next) => setAttribute('target_audience', next)} />
            <Field label="Tipo de pele" value={attribute('skin_type')} placeholder="Todos, seca, oleosa, sensível..." onChange={(next) => setAttribute('skin_type', next)} />
            <Field label="Registro Anvisa" value={attribute('anvisa_registration')} placeholder="Quando aplicável" onChange={(next) => setAttribute('anvisa_registration', next)} />
          </>
        )}
      </div>

      {segment === 'crafts' && (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <label className="flex items-center gap-3 text-sm font-medium text-amber-950">
            <input type="checkbox" checked={value.made_to_order} onChange={(event) => onChange('made_to_order', event.target.checked)} className="size-4 rounded border-amber-300" />
            Produto feito sob encomenda
          </label>
          {value.made_to_order && (
            <div className="max-w-52">
              <Field label="Prazo de produção (dias)" type="number" value={value.production_days ?? ''} onChange={(next) => onChange('production_days', next ? Number(next) : null)} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
