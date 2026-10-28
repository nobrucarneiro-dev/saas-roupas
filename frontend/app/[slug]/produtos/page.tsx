'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import type { Product, Tenant } from '@/types';
import { getInfoLoja, listarProdutosPublicos } from '@/services/lojaPublica';
import ProductCard from '@/components/loja/ProductCard';
import CategoryFilter from '@/components/loja/CategoryFilter';
import CatalogHeader from '@/components/loja/CatalogHeader';
import { VendorRatingWithReviews } from '@/components/loja/VendorRatingWithReviews';
import { SecureShoppingSection } from '@/components/loja/SecureShoppingSection';
import { LojaFooter } from '@/components/loja/LojaFooter';

// ─── Skeletons ────────────────────────────────────────────────────────────────

function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden animate-pulse">
      <div className="aspect-[4/5] bg-gray-200" />
      <div className="p-4 space-y-2">
        <div className="h-4 w-3/4 bg-gray-200 rounded" />
        <div className="h-5 w-1/3 bg-gray-100 rounded" />
      </div>
    </div>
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

// ─── Ícone de ordenação ──────────────────────────────────────────────────────

function IconChevronDown({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────

const PER_PAGE = 12;

export default function CatalogoProdutosPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [loja, setLoja] = useState<Tenant | null>(null);
  const [produtos, setProdutos] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sort, setSort] = useState('relevance');
  const [notFound, setNotFound] = useState(false);

  // Carrega info da loja (só uma vez)
  useEffect(() => {
    if (!slug) return;

    getInfoLoja(slug)
      .then((data) => setLoja(data))
      .catch(() => setNotFound(true));
  }, [slug]);

  // Carrega produtos iniciais
  const carregarProdutos = useCallback(
    async (pageNum: number, busca: string, resetar = false) => {
      if (resetar) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const result = await listarProdutosPublicos(slug, {
          page: pageNum,
          per_page: PER_PAGE,
          ...(busca ? { search: busca } : {}),
        });

        if (resetar) {
          setProdutos(result.data);
        } else {
          setProdutos((prev) => [...prev, ...result.data]);
        }

        setTotal(result.meta.total);
        setPage(result.meta.current_page);
        setHasMore(result.meta.current_page < result.meta.last_page);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [slug],
  );

  // Carrega produtos ao montar
  useEffect(() => {
    if (!slug) return;
    carregarProdutos(1, '', true);
  }, [slug, carregarProdutos]);

  // Debounce na busca
  useEffect(() => {
    const termo = searchQuery.trim();
    const timer = setTimeout(() => {
      setPage(1);
      carregarProdutos(1, termo, true);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, carregarProdutos]);

  const handleCarregarMais = () => {
    if (!loadingMore && hasMore) {
      carregarProdutos(page + 1, searchQuery, false);
    }
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(e.target.value);
  };

  if (!loading && notFound) return <LojaNotFound />;

  // Filtra produtos client-side
  let produtosFiltrados = [...produtos];
  const productCategories = Array.from(new Set(produtos.map((produto) => produto.category).filter((category): category is string => Boolean(category))));

  if (activeCategory.startsWith('category:')) {
    const category = activeCategory.slice('category:'.length);
    produtosFiltrados = produtosFiltrados.filter((produto) => produto.category === category);
  }

  // Filtro por busca
  if (searchQuery.trim()) {
    produtosFiltrados = produtosFiltrados.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }

  // Ordenação
  if (sort === 'price_asc') {
    produtosFiltrados.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    produtosFiltrados.sort((a, b) => b.price - a.price);
  } else if (sort === 'newest') {
    produtosFiltrados.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const buscaAtiva = searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <CatalogHeader
        loja={loja}
        lojaSlug={slug}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
      />

      <CategoryFilter
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        productCategories={productCategories}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm text-gray-600">
            {loading ? (
              <span className="inline-block h-5 w-32 bg-gray-200 rounded animate-pulse" />
            ) : (
              `${produtosFiltrados.length} ${produtosFiltrados.length === 1 ? 'produto disponível' : 'produtos disponíveis'}`
            )}
          </p>

          {/* Select de ordenação */}
          <div className="relative">
            <select
              value={sort}
              onChange={handleSortChange}
              className="appearance-none pl-4 pr-10 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
            >
              <option value="relevance">Relevância</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
              <option value="newest">Mais recentes</option>
            </select>
            <IconChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Grid de produtos */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: PER_PAGE }).map((_, i) => <ProductCardSkeleton key={i} />)
            : produtosFiltrados.length === 0
              ? <EmptyState buscaAtiva={buscaAtiva} />
              : produtosFiltrados.map((produto) => (
                  <ProductCard key={produto.id} produto={produto} lojaSlug={slug} />
                ))}
        </div>

        {/* Botão "Carregar mais" */}
        {!loading && hasMore && produtosFiltrados.length > 0 && (
          <div className="mt-8 flex justify-center">
            <button
              onClick={handleCarregarMais}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-full border-2 border-orange-300 text-orange-600 font-semibold text-sm hover:bg-orange-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingMore ? 'Carregando...' : 'Carregar mais produtos'}
            </button>
          </div>
        )}
      </main>

      {/* Seção de avaliação do vendedor com reviews */}
      <VendorRatingWithReviews slug={slug} />

      {/* Seção de compra segura com Mercado Pago */}
      <SecureShoppingSection />

      {/* Footer */}
      <LojaFooter loja={loja} lojaSlug={slug} />
    </div>
  );
}
