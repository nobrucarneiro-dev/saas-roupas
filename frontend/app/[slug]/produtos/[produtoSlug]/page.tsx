'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { Product, Tenant } from '@/types';
import { getInfoLoja, getProdutoPublico } from '@/services/lojaPublica';
import { trackFunnelEvent } from '@/services/funnelAnalytics';
import { useCarrinho } from '@/hooks/useCarrinho';
import { formatBRL, toFloat } from '@/lib/formatters';
import CatalogHeader from '@/components/loja/CatalogHeader';
import { SecureShoppingSection } from '@/components/loja/SecureShoppingSection';
import { LojaFooter } from '@/components/loja/LojaFooter';

const PRODUCT_ATTRIBUTE_LABELS: Record<string, string> = {
  gender: 'Público', material: 'Material', fit: 'Modelagem',
  personalization_options: 'Personalização', brand: 'Marca',
  part_number: 'Código da peça', vehicle_make: 'Marca do veículo',
  vehicle_model: 'Modelo', year_start: 'Ano inicial', year_end: 'Ano final',
  side: 'Lado / posição',
  product_type: 'Tipo de produto', fragrance_family: 'Família olfativa',
  concentration: 'Concentração', volume_ml: 'Volume (ml)',
  target_audience: 'Público', skin_type: 'Tipo de pele',
  anvisa_registration: 'Registro Anvisa',
};

// ─── Gerador de link WhatsApp ──────────────────────────────────────────────────

function gerarLinkWhatsApp(
  whatsapp: string,
  produto: Product,
  urlProduto: string,
  tamanho: string | null,
  cor: string | null,
  quantidade: number,
): string {
  const linhas: string[] = [
    'Olá! Tenho interesse no produto:',
    '',
    `*${produto.name}*`,
    `Preço: ${formatBRL(produto.price)}`,
  ];

  if (tamanho) linhas.push(`Tamanho: *${tamanho}*`);
  if (cor) linhas.push(`Cor: *${cor}*`);
  linhas.push(`Quantidade: *${quantidade}*`);
  linhas.push(`Total: *${formatBRL(toFloat(produto.price) * quantidade)}*`);
  linhas.push('');
  linhas.push(urlProduto);
  linhas.push('');
  linhas.push('Poderia me dar mais informações?');

  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(linhas.join('\n'))}`;
}

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconWhatsApp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function IconChevronLeft({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
  );
}

function IconChevronRight({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function IconImage({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  );
}

function IconCart({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
    </svg>
  );
}

function IconCheck({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

// ─── Galeria de imagens ────────────────────────────────────────────────────────

function Galeria({ images, nome }: { images: string[]; nome: string }) {
  const [indice, setIndice] = useState(0);

  const anterior = useCallback(() => {
    setIndice((i) => (i === 0 ? images.length - 1 : i - 1));
  }, [images.length]);

  const proximo = useCallback(() => {
    setIndice((i) => (i === images.length - 1 ? 0 : i + 1));
  }, [images.length]);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center rounded-[24px] bg-[#f3f5f3] text-[#b6bcb7]">
        <IconImage className="size-24" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Imagem principal em destaque */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-[24px] border border-[#e5e9e6] bg-[#f3f5f3] shadow-[0_16px_45px_rgba(32,50,37,0.08)]">
        <img
          src={images[indice]}
          alt={`${nome} — imagem ${indice + 1}`}
          className="w-full h-full object-cover"
        />

        {images.length > 1 && (
          <>
            <button
              onClick={anterior}
              aria-label="Imagem anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-700 rounded-full p-2.5 shadow-md transition-all backdrop-blur-sm hover:scale-105"
            >
              <IconChevronLeft className="size-5" />
            </button>
            <button
              onClick={proximo}
              aria-label="Próxima imagem"
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-700 rounded-full p-2.5 shadow-md transition-all backdrop-blur-sm hover:scale-105"
            >
              <IconChevronRight className="size-5" />
            </button>

            {/* Contador */}
            <div className="absolute top-3 right-3 bg-black/50 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
              {indice + 1}/{images.length}
            </div>

            {/* Dots */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndice(i)}
                  aria-label={`Ir para imagem ${i + 1}`}
                  className={`rounded-full transition-all duration-200 ${
                    i === indice
                      ? 'bg-white size-2.5'
                      : 'bg-white/50 size-2 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Miniaturas */}
      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setIndice(i)}
              aria-label={`Ver imagem ${i + 1}`}
              className={`flex-shrink-0 size-20 rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                i === indice
                  ? 'border-[#79a986] shadow-md scale-105'
                  : 'border-transparent opacity-70 hover:border-[#bdd6c3] hover:opacity-100'
              }`}
            >
              <img
                src={src}
                alt={`${nome} — miniatura ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Seletor de tamanho ────────────────────────────────────────────────────────

function SeletorTamanho({
  sizes,
  selecionado,
  onChange,
  shake,
}: {
  sizes: string[];
  selecionado: string | null;
  onChange: (size: string) => void;
  shake: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#555c56]">
          Tamanho
          {selecionado ? (
            <span className="ml-2 normal-case font-bold tracking-normal text-[#5d8768]">
              — {selecionado}
            </span>
          ) : (
            <span className="ml-2 normal-case font-normal text-red-400 text-xs">
              (obrigatório)
            </span>
          )}
        </h2>
      </div>
      <div
        className={`flex flex-wrap gap-2 ${shake ? 'animate-[shake_0.4s_ease-in-out]' : ''}`}
      >
        {sizes.map((size) => (
          <button
            key={size}
            onClick={() => onChange(size)}
            className={`h-11 min-w-[3rem] rounded-xl border px-3.5 text-sm font-bold transition-all duration-150 ${
              selecionado === size
                ? 'scale-105 border-[#171717] bg-[#171717] text-white shadow-sm'
                : 'border-[#dfe4e0] bg-white text-[#555c56] hover:border-[#8fb99a] hover:bg-[#f4f9f5] hover:text-[#42614a] hover:scale-105'
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}

function SeletorCor({
  colors,
  selecionada,
  onChange,
}: {
  colors: string[];
  selecionada: string | null;
  onChange: (color: string) => void;
}) {
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#555c56]">
          Cor
          {selecionada ? (
            <span className="ml-2 normal-case font-bold tracking-normal text-[#5d8768]">— {selecionada}</span>
          ) : (
            <span className="ml-2 text-xs font-normal normal-case text-red-400">(obrigatório)</span>
          )}
        </h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            className={`min-h-11 rounded-xl border px-4 text-sm font-bold transition-all duration-150 ${
              selecionada === color
                ? 'scale-105 border-[#171717] bg-[#171717] text-white shadow-sm'
                : 'border-[#dfe4e0] bg-white text-[#555c56] hover:border-[#8fb99a] hover:bg-[#f4f9f5]'
            }`}
          >
            {color}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Seletor de quantidade ─────────────────────────────────────────────────────

function SeletorQuantidade({
  quantidade,
  onChange,
  max,
}: {
  quantidade: number;
  onChange: (q: number) => void;
  max?: number;
}) {
  function decrementar() {
    if (quantidade > 1) onChange(quantidade - 1);
  }

  function incrementar() {
    if (max !== undefined && quantidade >= max) return;
    onChange(quantidade + 1);
  }

  return (
    <div>
      <h2 className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#555c56]">
        Quantidade
      </h2>
      <div className="flex items-center gap-4">
        <div className="inline-flex items-center overflow-hidden rounded-xl border border-[#dfe4e0] bg-white">
          <button
            onClick={decrementar}
            disabled={quantidade <= 1}
            aria-label="Diminuir quantidade"
            className="flex size-11 items-center justify-center text-xl font-bold text-[#5f665f] transition-colors hover:bg-[#f1f7f2] disabled:cursor-not-allowed disabled:opacity-30"
          >
            −
          </button>
          <span className="min-w-[3rem] text-center text-base font-bold text-gray-900 px-1 select-none">
            {quantidade}
          </span>
          <button
            onClick={incrementar}
            disabled={max !== undefined && quantidade >= max}
            aria-label="Aumentar quantidade"
            className="flex size-11 items-center justify-center text-xl font-bold text-[#5f665f] transition-colors hover:bg-[#f1f7f2] disabled:cursor-not-allowed disabled:opacity-30"
          >
            +
          </button>
        </div>
        {max !== undefined && max > 0 && (
          <p className="text-xs text-gray-400">{max} disponíveis</p>
        )}
      </div>
    </div>
  );
}

// ─── Toast de confirmação ──────────────────────────────────────────────────────

function ToastCarrinho({ visivel }: { visivel: boolean }) {
  return (
    <div
      aria-live="polite"
      className={`fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        visivel ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      <div className="flex items-center gap-2.5 bg-gray-900 text-white text-sm font-medium px-5 py-3 rounded-2xl shadow-xl whitespace-nowrap">
        <IconCheck className="size-4 text-green-400 flex-shrink-0" />
        Produto adicionado ao carrinho!
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProdutoSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 animate-pulse">
      <div className="aspect-[4/5] bg-gray-200 rounded-2xl" />
      <div className="space-y-6 py-2">
        <div className="space-y-3">
          <div className="h-9 w-3/4 bg-gray-200 rounded-lg" />
          <div className="h-12 w-2/5 bg-gray-100 rounded-lg" />
        </div>
        <div className="h-6 w-1/3 bg-gray-100 rounded-full" />
        <div className="space-y-2">
          <div className="h-4 w-full bg-gray-200 rounded" />
          <div className="h-4 w-5/6 bg-gray-200 rounded" />
          <div className="h-4 w-4/6 bg-gray-200 rounded" />
        </div>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 w-12 bg-gray-200 rounded-xl" />
          ))}
        </div>
        <div className="h-11 w-1/3 bg-gray-100 rounded-xl" />
        <div className="space-y-3 pt-2">
          <div className="h-14 w-full bg-gray-200 rounded-2xl" />
          <div className="h-14 w-full bg-gray-100 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

// ─── Produto não encontrado ────────────────────────────────────────────────────

function ProdutoNotFound({ lojaSlug }: { lojaSlug: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="text-5xl mb-4">📦</div>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Produto não encontrado</h1>
      <p className="text-sm text-gray-500 mb-6">
        Este produto não existe ou foi removido da loja.
      </p>
      <Link
        href={`/${lojaSlug}/produtos`}
        className="inline-flex items-center gap-2 rounded-xl bg-[#171717] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2b2b2b]"
      >
        <IconChevronLeft className="size-4" />
        Ver catálogo
      </Link>
    </div>
  );
}

// ─── Barra de ação sticky no mobile ───────────────────────────────────────────

function BarraAcaoMobile({
  produto,
  loja,
  onAddCart,
  onWhatsApp,
}: {
  produto: Product;
  loja: Tenant | null;
  onAddCart: () => void;
  onWhatsApp: () => void;
}) {
  const semEstoque = produto.stock === 0;

  if (semEstoque) return null;

  return (
    <div className="safe-area-pb fixed bottom-0 left-0 right-0 z-40 flex gap-2.5 border-t border-[#e2e7e3] bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md lg:hidden">
      <button
        onClick={onAddCart}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#171717] py-3 text-sm font-bold text-white transition-all hover:bg-[#2b2b2b] active:scale-[0.97]"
      >
        <IconCart className="size-4" />
        Carrinho
      </button>
      {loja?.whatsapp ? (
        <button
          onClick={onWhatsApp}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#6f9f7c] py-3 text-sm font-bold text-white transition-all hover:bg-[#5f8d6b] active:scale-[0.97]"
        >
          <IconWhatsApp className="size-4" />
          WhatsApp
        </button>
      ) : null}
    </div>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function ProdutoPublicoPage() {
  const params = useParams();
  const lojaSlug = params?.slug as string;
  const produtoSlug = params?.produtoSlug as string;

  const [loja, setLoja] = useState<Tenant | null>(null);
  const [produto, setProduto] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [tamanhoSelecionado, setTamanhoSelecionado] = useState<string | null>(null);
  const [corSelecionada, setCorSelecionada] = useState<string | null>(null);
  const [quantidade, setQuantidade] = useState(1);
  const [toastVisivel, setToastVisivel] = useState(false);
  const [shakeTamanho, setShakeTamanho] = useState(false);

  const { adicionarItem } = useCarrinho(lojaSlug);
  const eventoViewRegistrado = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!lojaSlug || !produtoSlug) return;

    async function carregar() {
      try {
        const [lojaData, produtoData] = await Promise.all([
          getInfoLoja(lojaSlug),
          getProdutoPublico(lojaSlug, produtoSlug),
        ]);
        setLoja(lojaData);
        setProduto(produtoData);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, [lojaSlug, produtoSlug]);

  useEffect(() => {
    if (!produto || eventoViewRegistrado.current) return;
    eventoViewRegistrado.current = true;
    trackFunnelEvent(lojaSlug, 'product_view', produto.id).catch(() => {});
  }, [produto, lojaSlug]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
    };
  }, []);

  function dispararShakeTamanho() {
    setShakeTamanho(true);
    shakeTimer.current = setTimeout(() => setShakeTamanho(false), 500);
  }

  function handleAdicionarCarrinho() {
    if (!produto) return;

    if ((precisaTamanho && !tamanhoSelecionado) || (precisaCor && !corSelecionada) || (temVariacoes && !variacaoSelecionada)) {
      dispararShakeTamanho();
      return;
    }

    adicionarItem({
      product_id: produto.id,
      product_name: produto.name,
      product_price: produto.price,
      product_slug: produto.slug,
      imagem: produto.images?.[0],
      variant_id: variacaoSelecionada?.id,
      size: tamanhoSelecionado ?? undefined,
      color: corSelecionada ?? undefined,
      available_stock: estoqueSelecionado,
      quantity: quantidade,
    });

    trackFunnelEvent(lojaSlug, 'add_to_cart', produto.id).catch(() => {});

    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastVisivel(true);
    toastTimer.current = setTimeout(() => setToastVisivel(false), 3000);
  }

  function handleWhatsAppClick() {
    if (!produto || !loja?.whatsapp) return;

    if ((precisaTamanho && !tamanhoSelecionado) || (precisaCor && !corSelecionada) || (temVariacoes && !variacaoSelecionada)) {
      dispararShakeTamanho();
      return;
    }

    trackFunnelEvent(lojaSlug, 'whatsapp_click', produto.id).catch(() => {});

    const urlProduto =
      typeof window !== 'undefined'
        ? window.location.href
        : `${lojaSlug}/produtos/${produtoSlug}`;

    const link = gerarLinkWhatsApp(
      loja.whatsapp,
      produto,
      urlProduto,
      tamanhoSelecionado,
      corSelecionada,
      quantidade,
    );
    window.open(link, '_blank', 'noopener,noreferrer');
  }

  const semEstoque = produto ? produto.stock === 0 : false;
  const variacoesAtivas = (produto?.variants ?? []).filter((variant) => variant.active !== false);
  const temVariacoes = produto?.inventory_type === 'variants' && variacoesAtivas.length > 0;
  const coresDisponiveis = Array.from(new Set(variacoesAtivas.map((variant) => variant.color).filter((color): color is string => Boolean(color))));
  const precisaCor = temVariacoes && coresDisponiveis.length > 0;
  const tamanhosDisponiveis = temVariacoes
    ? Array.from(new Set(variacoesAtivas
        .filter((variant) => !precisaCor || variant.color === corSelecionada)
        .filter((variant) => variant.stock > 0)
        .map((variant) => variant.size)
        .filter((size): size is string => Boolean(size))))
    : (produto?.sizes ?? []);
  const precisaTamanho = tamanhosDisponiveis.length > 0 || (temVariacoes && variacoesAtivas.some((variant) => Boolean(variant.size)));
  const variacaoSelecionada = temVariacoes
    ? variacoesAtivas.find((variant) =>
        (!precisaCor || variant.color === corSelecionada) &&
        (!precisaTamanho || variant.size === tamanhoSelecionado) &&
        variant.stock > 0)
    : undefined;
  const estoqueSelecionado = temVariacoes ? (variacaoSelecionada?.stock ?? 0) : (produto?.stock ?? 0);
  const podeComprar = !semEstoque && (!temVariacoes || Boolean(variacaoSelecionada));

  return (
    <>
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .animate-shake { animation: shake 0.4s ease-in-out; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div className="flex min-h-screen flex-col bg-white">
        <CatalogHeader loja={loja} lojaSlug={lojaSlug} hideSearch />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-7 sm:px-6 lg:px-8 lg:pb-16 lg:pt-9">

          {/* Breadcrumb */}
          <nav className="mb-8 flex items-center gap-1 text-xs font-medium text-[#7a807b] sm:text-sm">
            <Link href={`/${lojaSlug}`} className="transition-colors hover:text-[#5d8768]">
              Início
            </Link>
            <span className="mx-1 text-gray-300">/</span>
            <Link href={`/${lojaSlug}/produtos`} className="transition-colors hover:text-[#5d8768]">
              Catálogo
            </Link>
            {!loading && produto && (
              <>
                <span className="mx-1 text-gray-300">/</span>
                <span className="text-gray-800 font-medium truncate max-w-[200px]">{produto.name}</span>
              </>
            )}
          </nav>

          {loading ? (
            <ProdutoSkeleton />
          ) : !loading && notFound ? (
            <ProdutoNotFound lojaSlug={lojaSlug} />
          ) : produto ? (
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">

              {/* Galeria — sticky no desktop */}
              <div className="lg:sticky lg:top-24">
                <Galeria images={produto.images ?? []} nome={produto.name} />
              </div>

              {/* Detalhes */}
              <div className="flex flex-col gap-7 lg:rounded-[24px] lg:border lg:border-[#e8ebe8] lg:bg-[#fbfcfb] lg:p-8">

                {/* Nome + preço */}
                <div>
                  <span className="mb-3 inline-block text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e9d7b]">Seleção da loja</span>
                  <h1 className="text-3xl font-black leading-tight tracking-[-0.035em] text-[#1b1d1b] sm:text-4xl">
                    {produto.name}
                  </h1>
                  <div className="mt-4 flex items-end gap-3 flex-wrap">
                    <span className="text-4xl font-black tracking-tight text-[#171717]">
                      {formatBRL(produto.price)}
                    </span>
                    {quantidade > 1 && (
                      <span className="text-base text-gray-400 font-medium mb-1">
                        Total: {formatBRL(toFloat(produto.price) * quantidade)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Badge de estoque */}
                <div>
                  {semEstoque ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-50 text-red-600 text-sm font-semibold">
                      <span className="size-2 rounded-full bg-red-500 inline-block" />
                      Sem estoque
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d8e9dc] bg-[#f1f8f3] px-3.5 py-1.5 text-sm font-semibold text-[#557d60]">
                      <span className="inline-block size-2 rounded-full bg-[#6f9f7c]" />
                      {estoqueSelecionado === 1 || produto.stock === 1 ? 'Última peça' : `${produto.stock} em estoque`}
                    </span>
                  )}
                </div>

                {/* Descrição */}
                {produto.description && (
                  <div>
                    <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                      Descrição
                    </h2>
                    <p className="whitespace-pre-line text-sm leading-7 text-[#656b66]">
                      {produto.description}
                    </p>
                  </div>
                )}

                {(produto.category || produto.sku || Object.keys(produto.attributes ?? {}).length > 0 || produto.made_to_order) && (
                  <div className="rounded-xl border border-[#e3e9e4] bg-white p-4">
                    <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">Detalhes do produto</h2>
                    <dl className="grid gap-x-5 gap-y-2 text-sm sm:grid-cols-2">
                      {produto.category && <><dt className="text-gray-500">Categoria</dt><dd className="font-medium text-gray-800">{produto.category}</dd></>}
                      {produto.sku && <><dt className="text-gray-500">Código</dt><dd className="font-medium text-gray-800">{produto.sku}</dd></>}
                      {Object.entries(produto.attributes ?? {}).map(([key, value]) => (
                        <div key={key} className="contents"><dt className="text-gray-500">{PRODUCT_ATTRIBUTE_LABELS[key] ?? key}</dt><dd className="font-medium text-gray-800">{value}</dd></div>
                      ))}
                      {produto.made_to_order && <><dt className="text-gray-500">Produção</dt><dd className="font-medium text-amber-700">Sob encomenda · até {produto.production_days} dias</dd></>}
                    </dl>
                  </div>
                )}

                {precisaCor && (
                  <div className={shakeTamanho ? 'animate-shake' : ''}>
                    <SeletorCor
                      colors={coresDisponiveis}
                      selecionada={corSelecionada}
                      onChange={(color) => {
                        setCorSelecionada(color);
                        setTamanhoSelecionado(null);
                        setQuantidade(1);
                        setShakeTamanho(false);
                      }}
                    />
                  </div>
                )}

                {/* Seletor de tamanho */}
                {precisaTamanho && (!precisaCor || corSelecionada) && (
                  <div className={shakeTamanho ? 'animate-shake' : ''}>
                    <SeletorTamanho
                      sizes={tamanhosDisponiveis}
                      selecionado={tamanhoSelecionado}
                      onChange={(s) => {
                        setTamanhoSelecionado(s);
                        setQuantidade(1);
                        setShakeTamanho(false);
                      }}
                      shake={false}
                    />
                    {shakeTamanho && (
                      <p className="mt-2 text-xs text-red-500 font-semibold">
                        ⚠ Selecione as opções disponíveis antes de continuar.
                      </p>
                    )}
                  </div>
                )}

                {/* Seletor de quantidade */}
                {podeComprar && (
                  <SeletorQuantidade
                    quantidade={quantidade}
                    onChange={setQuantidade}
                    max={estoqueSelecionado > 0 ? estoqueSelecionado : undefined}
                  />
                )}

                {/* Botões de ação — desktop */}
                {!semEstoque && (
                  <div className="hidden lg:flex flex-col gap-3 pt-1">
                    <button
                      onClick={handleAdicionarCarrinho}
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#171717] px-6 py-4 text-base font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2b2b2b] hover:shadow-lg active:scale-[0.98]"
                    >
                      <IconCart className="size-5" />
                      Adicionar ao carrinho
                    </button>

                    {loja?.whatsapp ? (
                      <button
                        onClick={handleWhatsAppClick}
                        className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-[#7eaa89] bg-[#D8EDDE] px-6 py-4 text-base font-bold text-[#294b32] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#c3dfca] hover:shadow-lg active:scale-[0.98]"
                      >
                        <IconWhatsApp className="size-6" />
                        Comprar via WhatsApp
                      </button>
                    ) : (
                      <p className="text-sm text-gray-400 text-center py-2">
                        Contato via WhatsApp não configurado pela loja.
                      </p>
                    )}
                  </div>
                )}

                {semEstoque && loja?.whatsapp && (
                  <button
                    disabled
                    className="hidden lg:inline-flex w-full items-center justify-center gap-3 px-6 py-4 text-base font-bold bg-gray-200 text-gray-400 cursor-not-allowed rounded-2xl"
                  >
                    <IconWhatsApp className="size-6" />
                    Produto indisponível
                  </button>
                )}

                {/* Mini-badges de confiança */}
                <div className="flex flex-wrap gap-4 border-t border-[#e7eae7] pt-5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-3.5 text-emerald-500">
                      <path fillRule="evenodd" d="M16.403 12.652a3 3 0 000-5.304 3 3 0 00-3.75-3.751 3 3 0 00-5.305 0 3 3 0 00-3.751 3.75 3 3 0 000 5.305 3 3 0 003.75 3.751 3 3 0 005.305 0 3 3 0 003.751-3.75zm-2.546-4.46a.75.75 0 00-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                    </svg>
                    Loja verificada
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-3.5 text-[#6f9f7c]">
                      <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                    </svg>
                    Navegação protegida
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-3.5 text-[#6f9f7c]">
                      <path d="M6.5 3c-1.051 0-2.093.04-3.125.117A1.49 1.49 0 002 4.607V10.5h9V4.606c0-.771-.59-1.43-1.375-1.489A41.35 41.35 0 006.5 3zM2 12v2.5A1.5 1.5 0 003.5 16h.041a3 3 0 015.918 0h.791a.75.75 0 00.75-.75V12H2z" />
                      <path d="M6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM13.25 5a.75.75 0 00-.75.75v8.514a3.001 3.001 0 014.893 1.44c.37-.275.607-.719.607-1.204v-2.553l-2.25-2.25v-1.5l2.25-2.25V6.25a.75.75 0 00-.75-.75h-4z" />
                      <path d="M14.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                    </svg>
                    Atendimento direto
                  </span>
                </div>

                {/* Voltar ao catálogo */}
                <Link
                  href={`/${lojaSlug}/produtos`}
                  className="group inline-flex w-fit items-center gap-1.5 text-sm text-[#686e69] transition-colors hover:text-[#5d8768]"
                >
                  <IconChevronLeft className="size-4 group-hover:-translate-x-0.5 transition-transform" />
                  Voltar ao catálogo
                </Link>
              </div>
            </div>
          ) : null}
        </main>

        <SecureShoppingSection />
        <LojaFooter loja={loja} lojaSlug={lojaSlug} />
      </div>

      {/* Barra de ação sticky no mobile */}
      {produto && (
        <BarraAcaoMobile
          produto={produto}
          loja={loja}
          onAddCart={handleAdicionarCarrinho}
          onWhatsApp={handleWhatsAppClick}
        />
      )}

      <ToastCarrinho visivel={toastVisivel} />
    </>
  );
}
