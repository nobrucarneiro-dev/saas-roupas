'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { Product, Tenant } from '@/types';
import { getInfoLoja, getProdutoPublico, registrarEventoPublico } from '@/services/lojaPublica';
import { useCarrinho } from '@/hooks/useCarrinho';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// ─── Gerador de link WhatsApp ──────────────────────────────────────────────────

function gerarLinkWhatsApp(
  whatsapp: string,
  produto: Product,
  urlProduto: string,
  tamanho: string | null,
  quantidade: number,
): string {
  const linhas: string[] = [
    'Olá! Tenho interesse no produto:',
    '',
    `*${produto.name}*`,
    `Preço: ${formatCurrency(produto.price)}`,
  ];

  if (tamanho) linhas.push(`Tamanho: *${tamanho}*`);
  linhas.push(`Quantidade: *${quantidade}*`);
  linhas.push(`Total: *${formatCurrency(produto.price * quantidade)}*`);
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
      <div className="aspect-[4/5] bg-gray-100 rounded-2xl flex items-center justify-center text-gray-300">
        <IconImage className="size-24" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Imagem principal em destaque */}
      <div className="relative aspect-[4/5] bg-gray-100 rounded-2xl overflow-hidden shadow-md">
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
                  ? 'border-indigo-500 shadow-md scale-105'
                  : 'border-transparent hover:border-gray-300 opacity-70 hover:opacity-100'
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
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Tamanho
          {selecionado ? (
            <span className="ml-2 normal-case font-bold text-indigo-600">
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
            className={`min-w-[3rem] h-11 px-3.5 rounded-xl text-sm font-bold border-2 transition-all duration-150 ${
              selecionado === size
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm scale-105'
                : 'bg-white border-gray-200 text-gray-700 hover:border-indigo-400 hover:text-indigo-600 hover:scale-105'
            }`}
          >
            {size}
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
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2.5">
        Quantidade
      </h2>
      <div className="flex items-center gap-4">
        <div className="inline-flex items-center border-2 border-gray-200 rounded-xl overflow-hidden">
          <button
            onClick={decrementar}
            disabled={quantidade <= 1}
            aria-label="Diminuir quantidade"
            className="size-11 flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold text-xl"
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
            className="size-11 flex items-center justify-center text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold text-xl"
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
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors"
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
  tamanhoSelecionado,
  quantidade,
  onAddCart,
  onWhatsApp,
}: {
  produto: Product;
  loja: Tenant | null;
  tamanhoSelecionado: string | null;
  quantidade: number;
  onAddCart: () => void;
  onWhatsApp: () => void;
}) {
  const semEstoque = produto.stock === 0;

  if (semEstoque) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 px-4 py-3 flex gap-2.5 lg:hidden safe-area-pb shadow-2xl">
      <button
        onClick={onAddCart}
        className="flex-1 inline-flex items-center justify-center gap-2 py-3 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all active:scale-[0.97]"
      >
        <IconCart className="size-4" />
        Carrinho
      </button>
      {loja?.whatsapp ? (
        <button
          onClick={onWhatsApp}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3 text-sm font-bold bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-xl transition-all active:scale-[0.97]"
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
    registrarEventoPublico(lojaSlug, {
      product_id: produto.id,
      action: 'view',
    }).catch(() => {});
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

    const temSizes = produto.sizes && produto.sizes.length > 0;
    if (temSizes && !tamanhoSelecionado) {
      dispararShakeTamanho();
      return;
    }

    adicionarItem({
      product_id: produto.id,
      product_name: produto.name,
      product_price: produto.price,
      product_slug: produto.slug,
      imagem: produto.images?.[0],
      size: tamanhoSelecionado ?? undefined,
      quantity: quantidade,
    });

    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastVisivel(true);
    toastTimer.current = setTimeout(() => setToastVisivel(false), 3000);
  }

  function handleWhatsAppClick() {
    if (!produto || !loja?.whatsapp) return;

    const temSizes = produto.sizes && produto.sizes.length > 0;
    if (temSizes && !tamanhoSelecionado) {
      dispararShakeTamanho();
      return;
    }

    registrarEventoPublico(lojaSlug, {
      product_id: produto.id,
      action: 'whatsapp_click',
    }).catch(() => {});

    const urlProduto =
      typeof window !== 'undefined'
        ? window.location.href
        : `${lojaSlug}/produtos/${produtoSlug}`;

    const link = gerarLinkWhatsApp(
      loja.whatsapp,
      produto,
      urlProduto,
      tamanhoSelecionado,
      quantidade,
    );
    window.open(link, '_blank', 'noopener,noreferrer');
  }

  if (!loading && notFound) return <ProdutoNotFound lojaSlug={lojaSlug} />;

  const semEstoque = produto ? produto.stock === 0 : false;
  const temSizes = produto && produto.sizes && produto.sizes.length > 0;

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

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-28 lg:pb-10">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-sm text-gray-500 mb-8">
          <Link href={`/${lojaSlug}`} className="hover:text-indigo-600 transition-colors">
            Início
          </Link>
          <span className="mx-1 text-gray-300">/</span>
          <Link href={`/${lojaSlug}/produtos`} className="hover:text-indigo-600 transition-colors">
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
        ) : produto ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">

            {/* Galeria — sticky no desktop */}
            <div className="lg:sticky lg:top-6">
              <Galeria images={produto.images ?? []} nome={produto.name} />
            </div>

            {/* Detalhes */}
            <div className="flex flex-col gap-7">

              {/* Nome + preço */}
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight tracking-tight">
                  {produto.name}
                </h1>
                <div className="mt-4 flex items-end gap-3 flex-wrap">
                  <span className="text-4xl font-black text-indigo-600">
                    {formatCurrency(produto.price)}
                  </span>
                  {quantidade > 1 && (
                    <span className="text-base text-gray-400 font-medium mb-1">
                      Total: {formatCurrency(produto.price * quantidade)}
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
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-green-50 text-green-600 text-sm font-semibold">
                    <span className="size-2 rounded-full bg-green-500 inline-block" />
                    {produto.stock > 0 ? `${produto.stock} em estoque` : 'Disponível'}
                  </span>
                )}
              </div>

              {/* Descrição */}
              {produto.description && (
                <div>
                  <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                    Descrição
                  </h2>
                  <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                    {produto.description}
                  </p>
                </div>
              )}

              {/* Seletor de tamanho */}
              {temSizes && (
                <div className={shakeTamanho ? 'animate-shake' : ''}>
                  <SeletorTamanho
                    sizes={produto.sizes}
                    selecionado={tamanhoSelecionado}
                    onChange={(s) => {
                      setTamanhoSelecionado(s);
                      setShakeTamanho(false);
                    }}
                    shake={false}
                  />
                  {shakeTamanho && (
                    <p className="mt-2 text-xs text-red-500 font-semibold">
                      ⚠ Selecione um tamanho antes de continuar.
                    </p>
                  )}
                </div>
              )}

              {/* Seletor de quantidade */}
              {!semEstoque && (
                <SeletorQuantidade
                  quantidade={quantidade}
                  onChange={setQuantidade}
                  max={produto.stock > 0 ? produto.stock : undefined}
                />
              )}

              {/* Botões de ação — visíveis apenas no desktop */}
              {!semEstoque && (
                <div className="hidden lg:flex flex-col gap-3 pt-1">
                  <button
                    onClick={handleAdicionarCarrinho}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 active:scale-[0.98]"
                  >
                    <IconCart className="size-5" />
                    Adicionar ao carrinho
                  </button>

                  {loja?.whatsapp ? (
                    <button
                      onClick={handleWhatsAppClick}
                      className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 text-base font-bold bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 active:scale-[0.98]"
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

              {/* Voltar ao catálogo */}
              <Link
                href={`/${lojaSlug}/produtos`}
                className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-indigo-600 transition-colors group w-fit"
              >
                <IconChevronLeft className="size-4 group-hover:-translate-x-0.5 transition-transform" />
                Voltar ao catálogo
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {/* Barra de ação sticky no mobile */}
      {produto && (
        <BarraAcaoMobile
          produto={produto}
          loja={loja}
          tamanhoSelecionado={tamanhoSelecionado}
          quantidade={quantidade}
          onAddCart={handleAdicionarCarrinho}
          onWhatsApp={handleWhatsAppClick}
        />
      )}

      <ToastCarrinho visivel={toastVisivel} />
    </>
  );
}
