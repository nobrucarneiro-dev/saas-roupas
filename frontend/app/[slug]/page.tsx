'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import type { Tenant, Product } from '@/types';
import { getInfoLoja, listarProdutosPublicos } from '@/services/lojaPublica';
import { ModalAvaliacao } from '@/components/loja/ModalAvaliacao';
import { VendorRatingWithReviews } from '@/components/loja/VendorRatingWithReviews';
import { SecureShoppingSection } from '@/components/loja/SecureShoppingSection';
import { LojaFooter } from '@/components/loja/LojaFooter';
import ProductCard from '@/components/loja/ProductCard';
import CategoryFilter from '@/components/loja/CategoryFilter';
import CatalogHeader from '@/components/loja/CatalogHeader';
import { trackFunnelEvent } from '@/services/funnelAnalytics';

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

function EmptyState() {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
      <div className="text-5xl mb-4">📦</div>
      <h3 className="text-base font-semibold text-gray-800 mb-1">
        Nenhum produto disponível
      </h3>
      <p className="text-sm text-gray-500 max-w-xs">
        Esta loja ainda não adicionou produtos ao catálogo.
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

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  camisetas: ['camiseta', 'camisa', 'blusa', 'regata', 'top'],
  calcas: ['calça', 'calca', 'short', 'bermuda'],
  vestidos: ['vestido', 'saia', 'macaquinho'],
  casacos: ['casaco', 'jaqueta', 'moletom', 'blazer'],
};

function pertenceACategoria(produto: Product, categoria: string): boolean {
  if (categoria === 'all') return true;
  if (categoria.startsWith('category:')) return produto.category === categoria.slice('category:'.length);

  const nome = produto.name.toLocaleLowerCase('pt-BR');
  const termosConhecidos = Object.values(CATEGORY_KEYWORDS).flat();

  if (categoria === 'outros') {
    return !termosConhecidos.some((termo) => nome.includes(termo));
  }

  return (CATEGORY_KEYWORDS[categoria] ?? []).some((termo) => nome.includes(termo));
}

function StoreHero({ loja, produtos }: { loja: Tenant | null; produtos: Product[] }) {
  const destaques = produtos.filter((produto) => produto.images?.[0] && produto.stock > 0).slice(0, 2);
  const hero = {
    fashion: ['Moda para vestir o seu melhor momento.', 'Peças selecionadas, compra simples e uma experiência feita para você descobrir seu próximo look sem complicação.'],
    crafts: ['Peças feitas com cuidado e personalidade.', 'Descubra criações artesanais, itens personalizados e produtos feitos sob encomenda diretamente com quem produz.'],
    auto_parts: ['A peça certa para o seu veículo.', 'Consulte aplicações, referências e disponibilidade de faróis e autopeças com atendimento direto da loja.'],
    beauty: ['Beleza e fragrâncias para cada momento.', 'Encontre cosméticos, perfumes e cuidados pessoais com detalhes de marca, fragrância, volume e indicação de uso.'],
  }[loja?.business_segment ?? 'fashion'];

  return (
    <section className="relative overflow-hidden bg-[linear-gradient(135deg,#D8EDDE_0%,#f4faf6_62%,#ffffff_100%)]">
      <div className="absolute -left-20 -top-28 size-72 rounded-full border border-white/70 bg-white/25" />
      <div className="absolute -bottom-32 right-[34%] size-80 rounded-full border border-[#b7d8c0]/60" />

      <div className="relative mx-auto grid min-h-[440px] max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-16">
        <div className="max-w-2xl">
          <span className="mb-5 inline-flex items-center rounded-full border border-[#91b99c]/40 bg-white/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#41604a] backdrop-blur">
            Curadoria especial · {loja?.name || 'Feirafy'}
          </span>
          <h2 className="max-w-xl text-4xl font-black leading-[1.04] tracking-[-0.045em] text-[#171717] sm:text-5xl lg:text-6xl">
            {hero[0]}
          </h2>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#5f665f] sm:text-lg">
            {hero[1]}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#catalogo" className="inline-flex h-12 items-center justify-center rounded-xl bg-[#171717] px-6 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#2c2c2c] hover:shadow-lg">
              Ver produtos
            </a>
            <span className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#a9cdb2] bg-white/60 px-4 text-xs font-semibold text-[#41604a]">
              <span className="size-2 rounded-full bg-[#6f9f7c]" />
              Loja verificada
            </span>
          </div>
        </div>

        <div className="relative hidden h-[330px] lg:block" aria-hidden="true">
          <div className="absolute right-0 top-0 h-[285px] w-[215px] rotate-3 overflow-hidden rounded-[28px] border-[6px] border-white bg-[#edf4ef] shadow-[0_24px_70px_rgba(43,75,51,0.18)]">
            {destaques[0] ? <img src={destaques[0].images?.[0]} alt="" className="h-full w-full object-cover" /> : <div className="h-full bg-[#bcdcc5]" />}
          </div>
          <div className="absolute bottom-0 left-12 h-[245px] w-[185px] -rotate-3 overflow-hidden rounded-[26px] border-[6px] border-white bg-[#f7f2e9] shadow-[0_20px_55px_rgba(43,75,51,0.14)]">
            {destaques[1] ? <img src={destaques[1].images?.[0]} alt="" className="h-full w-full object-cover" /> : <div className="h-full bg-[#f0dfc3]" />}
          </div>
          <div className="absolute bottom-2 right-6 rounded-2xl bg-white px-4 py-3 shadow-lg">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#7b817c]">Compra segura</p>
            <p className="mt-1 text-sm font-extrabold text-[#1d211e]">Do catálogo à sua casa</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────

const PER_PAGE = 12;

export default function LojaPublicaPage() {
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
  const [modalAvaliacaoAberto, setModalAvaliacaoAberto] = useState(false);
  const [refreshReviews, setRefreshReviews] = useState(0);
  const storeViewTracked = useRef(false);

  // Carrega info da loja (só uma vez)
  useEffect(() => {
    if (!slug) return;

    getInfoLoja(slug)
      .then((data) => {
        setLoja(data);
        if (!storeViewTracked.current) {
          storeViewTracked.current = true;
          trackFunnelEvent(slug, 'store_view').catch(() => {});
        }
      })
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

  // Filtro por busca
  if (searchQuery.trim()) {
    produtosFiltrados = produtosFiltrados.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }

  // Categorias derivadas do nome enquanto o catálogo ainda não possui uma
  // coluna de categoria no backend.
  produtosFiltrados = produtosFiltrados.filter((produto) =>
    pertenceACategoria(produto, activeCategory),
  );
  const productCategories = Array.from(new Set(produtos.map((produto) => produto.category).filter((category): category is string => Boolean(category))));

  // Ordenação
  if (sort === 'price_asc') {
    produtosFiltrados.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    produtosFiltrados.sort((a, b) => b.price - a.price);
  } else if (sort === 'newest') {
    produtosFiltrados.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      <CatalogHeader
        loja={loja}
        lojaSlug={slug}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
      />

      <StoreHero loja={loja} produtos={produtos} />

      <CategoryFilter
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        productCategories={productCategories}
      />

      <main id="catalogo" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-9 text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6e9d7b]">Seleção da loja</span>
          <h2 className="mt-2 text-3xl font-black tracking-[-0.035em] text-[#171717] sm:text-4xl">Nossa vitrine</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#717671]">Encontre produtos selecionados pela loja e compre pelo canal que preferir.</p>
        </div>

        {/* Toolbar */}
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#eceeec] pb-4">
          <p className="text-sm text-[#6b706b]" aria-live="polite">
            {loading ? (
              <span className="inline-block h-5 w-32 bg-gray-200 rounded animate-pulse" />
            ) : (
              `${produtosFiltrados.length} de ${total} ${total === 1 ? 'produto' : 'produtos'}`
            )}
          </p>

          {/* Select de ordenação */}
          <div className="relative">
            <select
              value={sort}
              onChange={handleSortChange}
              aria-label="Ordenar produtos"
              className="h-10 cursor-pointer appearance-none rounded-lg border border-[#dfe3df] bg-white pl-3 pr-9 text-xs font-semibold text-[#4c514d] outline-none transition focus:border-[#91b99c] focus:ring-4 focus:ring-[#D8EDDE]/60 sm:pl-4 sm:text-sm"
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
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {loading
            ? Array.from({ length: PER_PAGE }).map((_, i) => <ProductCardSkeleton key={i} />)
            : produtosFiltrados.length === 0
              ? <EmptyState />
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
              className="inline-flex items-center gap-2 rounded-xl border border-[#9fc4a8] px-8 py-3 text-sm font-bold text-[#456a4f] transition hover:bg-[#f1f7f2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingMore ? 'Carregando...' : 'Carregar mais produtos'}
            </button>
          </div>
        )}
      </main>

      {/* Seção de avaliação do vendedor com reviews combinados */}
      <VendorRatingWithReviews
        key={refreshReviews}
        slug={slug}
        onAvaliarClick={() => setModalAvaliacaoAberto(true)}
      />

      {/* Seção de compra segura com Mercado Pago */}
      <SecureShoppingSection />

      {/* Footer */}
      <LojaFooter loja={loja} lojaSlug={slug} />

      {/* Modal de avaliação */}
      {modalAvaliacaoAberto && (
        <ModalAvaliacao
          slug={slug}
          onClose={() => setModalAvaliacaoAberto(false)}
          onSuccess={() => {
            setRefreshReviews((prev) => prev + 1);
          }}
        />
      )}
    </div>
  );
}
