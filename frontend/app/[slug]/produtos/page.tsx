'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Product } from '@/types';
import { getInfoLoja, listarProdutosPublicos } from '@/services/lojaPublica';
// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconSearch({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.804 7.5 7.5 0 0015.803 15.803z" />
    </svg>
  );
}

function IconX({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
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

// ─── Skeletons ────────────────────────────────────────────────────────────────

function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden animate-pulse">
      <div className="aspect-square bg-gray-200" />
      <div className="p-4 space-y-2">
        <div className="h-4 w-3/4 bg-gray-200 rounded" />
        <div className="h-5 w-1/3 bg-gray-100 rounded" />
      </div>
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-7 w-48 bg-gray-200 rounded mb-1" />
      <div className="h-4 w-32 bg-gray-100 rounded" />
    </div>
  );
}

// ─── Card de produto ──────────────────────────────────────────────────────────

function ProductCard({ produto, lojaSlug }: { produto: Product; lojaSlug: string }) {
  const imagem = produto.images?.[0];
  const semEstoque = produto.stock === 0;

  return (
    <Link
      href={`/${lojaSlug}/produtos/${produto.slug}`}
      className="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-md hover:border-gray-300 transition-all duration-200 block"
    >
      <div className="aspect-square bg-gray-100 overflow-hidden relative">
        {imagem ? (
          <img
            src={imagem}
            alt={produto.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <IconImage className="size-12" />
          </div>
        )}
        {semEstoque && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-full">
              Sem estoque
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="text-sm font-medium text-gray-900 leading-snug line-clamp-2">{produto.name}</p>
        <p className="mt-1.5 text-base font-bold text-indigo-600">{formatCurrency(produto.price)}</p>
        <span className="mt-3 flex items-center justify-center w-full py-2 rounded-xl bg-indigo-600 group-hover:bg-indigo-700 text-white text-xs font-semibold transition-colors">
          Ver produto
        </span>
      </div>
    </Link>
  );
}

// ─── Estado vazio ─────────────────────────────────────────────────────────────

function EmptyState({ buscaAtiva }: { buscaAtiva: boolean }) {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
      <div className="text-5xl mb-4">{buscaAtiva ? '🔍' : '📦'}</div>
      <h3 className="text-base font-semibold text-gray-800 mb-1">
        {buscaAtiva ? 'Nenhum produto encontrado' : 'Nenhum produto disponível'}
      </h3>
      <p className="text-sm text-gray-500 max-w-xs">
        {buscaAtiva
          ? 'Tente buscar por outro termo ou remova o filtro.'
          : 'Esta loja ainda não adicionou produtos ao catálogo.'}
      </p>
    </div>
  );
}

// ─── Loja não encontrada ──────────────────────────────────────────────────────

function LojaNotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="text-5xl mb-4">🏪</div>
      <h1 className="text-xl font-bold text-gray-900 mb-2">Loja não encontrada</h1>
      <p className="text-sm text-gray-500">
        Esta loja não existe ou foi desativada. Verifique o endereço e tente novamente.
      </p>
    </div>
  );
}

// ─── Componente de paginação numérica ─────────────────────────────────────────

function PaginacaoNumerica({
  currentPage,
  lastPage,
  slug,
  search,
}: {
  currentPage: number;
  lastPage: number;
  slug: string;
  search: string;
}) {
  const basePath = `/${slug}/produtos`;

  function buildHref(page: number): string {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (page > 1) params.set('page', String(page));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  const paginas: number[] = [];
  const delta = 2;
  const inicio = Math.max(1, currentPage - delta);
  const fim = Math.min(lastPage, currentPage + delta);
  for (let i = inicio; i <= fim; i++) {
    paginas.push(i);
  }

  if (lastPage <= 1) return null;

  return (
    <nav className="flex items-center justify-center gap-1 mt-8" aria-label="Paginação">
      {currentPage > 1 && (
        <Link
          href={buildHref(currentPage - 1)}
          className="inline-flex items-center justify-center size-10 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
          aria-label="Página anterior"
        >
          <IconChevronLeft className="size-5" />
        </Link>
      )}
      {paginas[0]! > 1 && (
        <>
          <Link
            href={buildHref(1)}
            className="inline-flex items-center justify-center size-10 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            1
          </Link>
          {paginas[0]! > 2 && <span className="px-2 text-gray-400">…</span>}
        </>
      )}
      {paginas.map((p) => (
        <Link
          key={p}
          href={buildHref(p)}
          className={`inline-flex items-center justify-center size-10 rounded-lg text-sm font-medium transition-colors ${
            p === currentPage
              ? 'bg-indigo-600 text-white border border-indigo-600'
              : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          {p}
        </Link>
      ))}
      {paginas[paginas.length - 1]! < lastPage && (
        <>
          {paginas[paginas.length - 1]! < lastPage - 1 && <span className="px-2 text-gray-400">…</span>}
          <Link
            href={buildHref(lastPage)}
            className="inline-flex items-center justify-center size-10 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            {lastPage}
          </Link>
        </>
      )}
      {currentPage < lastPage && (
        <Link
          href={buildHref(currentPage + 1)}
          className="inline-flex items-center justify-center size-10 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
          aria-label="Próxima página"
        >
          <IconChevronRight className="size-5" />
        </Link>
      )}
    </nav>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────

const PER_PAGE = 12;

export default function CatalogoProdutosPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params?.slug as string;

  const router = useRouter();
  const pageFromUrl = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const searchFromUrl = searchParams.get('search') ?? '';

  const [produtos, setProdutos] = useState<Product[]>([]);
  const [buscaInput, setBuscaInput] = useState(searchFromUrl);

  // Sincroniza input com URL quando a navegação é externa (ex: link, voltar)
  useEffect(() => {
    setBuscaInput((prev) => (prev !== searchFromUrl ? searchFromUrl : prev));
  }, [searchFromUrl]);
  const [currentPage, setCurrentPage] = useState(pageFromUrl);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Carrega info da loja (só uma vez)
  useEffect(() => {
    if (!slug) return;
    getInfoLoja(slug).catch(() => setNotFound(true));
  }, [slug]);

  // Carrega produtos paginados (fonte única: URL)
  const carregarProdutos = useCallback(
    async (page: number, termoBusca: string) => {
      setLoading(true);
      try {
        const result = await listarProdutosPublicos(slug, {
          page,
          per_page: PER_PAGE,
          ...(termoBusca ? { search: termoBusca } : {}),
        });

        setProdutos(result.data);
        setCurrentPage(result.meta.current_page);
        setLastPage(result.meta.last_page);
        setTotal(result.meta.total);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    },
    [slug],
  );

  // Debounce: ao digitar na busca, atualiza URL (page volta para 1 ao buscar/limpar)
  useEffect(() => {
    const termo = buscaInput.trim();
    const searchNaUrl = searchParams.get('search') ?? '';
    if (termo === searchNaUrl) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (termo) params.set('search', termo);
      const targetUrl = `/${slug}/produtos${params.toString() ? `?${params.toString()}` : ''}`;
      router.replace(targetUrl);
    }, 400);
    return () => clearTimeout(timer);
  }, [buscaInput, slug, router, searchParams]);

  // Carrega produtos quando page ou search mudam na URL
  const pageParam = searchParams.get('page') ?? '1';
  const searchParam = searchParams.get('search') ?? '';
  useEffect(() => {
    if (!slug) return;
    const page = Math.max(1, parseInt(pageParam, 10) || 1);
    carregarProdutos(page, searchParam);
  }, [slug, pageParam, searchParam, carregarProdutos]);

  function limparBusca() {
    setBuscaInput('');
  }

  if (!loading && notFound) return <LojaNotFound />;

  const buscaAtiva = buscaInput.trim().length > 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">

      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <Link
            href={`/${slug}`}
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3 transition-colors group"
          >
            <IconChevronLeft className="size-4 group-hover:-translate-x-0.5 transition-transform" />
            Voltar para a loja
          </Link>

          {loading ? (
            <HeaderSkeleton />
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-900">Catálogo</h1>
              {total > 0 && (
                <p className="text-sm text-gray-500 mt-0.5">
                  {total} {total === 1 ? 'produto disponível' : 'produtos disponíveis'}
                </p>
              )}
            </>
          )}
        </div>

        {/* Campo de busca */}
        <div className="relative w-full sm:w-72">
          <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={buscaInput}
            onChange={(e) => setBuscaInput(e.target.value)}
            placeholder="Buscar produtos..."
            className="w-full pl-9 pr-9 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder:text-gray-400"
          />
          {buscaInput && (
            <button
              onClick={limparBusca}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Limpar busca"
            >
              <IconX className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Grid de produtos */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: PER_PAGE }).map((_, i) => <ProductCardSkeleton key={i} />)
          : produtos.length === 0
            ? <EmptyState buscaAtiva={buscaAtiva} />
            : produtos.map((produto) => (
                <ProductCard key={produto.id} produto={produto} lojaSlug={slug} />
              ))}
      </div>

      {/* Paginação numérica */}
      {!loading && produtos.length > 0 && (
        <PaginacaoNumerica
          currentPage={currentPage}
          lastPage={lastPage}
          slug={slug}
          search={searchParam}
        />
      )}

      {/* Rodapé de paginação */}
      {!loading && produtos.length > 0 && (
        <p className="mt-6 text-center text-xs text-gray-400">
          Página {currentPage} de {lastPage} — {total} {total === 1 ? 'produto' : 'produtos'} no total
        </p>
      )}
    </div>
  );
}
