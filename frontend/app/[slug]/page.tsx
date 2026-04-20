'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { Tenant, Product } from '@/types';
import { getInfoLoja, listarProdutosPublicos } from '@/services/lojaPublica';
import { ReviewSection } from '@/components/loja/ReviewSection';
import { ModalAvaliacao } from '@/components/loja/ModalAvaliacao';
import { formatBRL } from '@/lib/formatters';

// ─── Componente de bandeirinhas decorativas ──────────────────────────────────

function Bandeirinhas() {
  const colors = ['#F97316', '#FACC15', '#8B5CF6', '#F97316', '#FACC15', '#8B5CF6', '#F97316', '#FACC15'];
  
  return (
    <div className="absolute top-0 left-0 right-0 h-12 overflow-hidden">
      <div className="flex justify-around">
        {colors.map((color, i) => (
          <svg key={i} width="40" height="48" viewBox="0 0 40 48" className="opacity-80">
            <polygon points="0,0 40,0 20,40" fill={color} />
            <line x1="20" y1="0" x2="20" y2="48" stroke="#FFFFFF" strokeWidth="1" opacity="0.3" />
          </svg>
        ))}
      </div>
    </div>
  );
}

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconWhatsApp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function IconInstagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

function IconArrowRight({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function HeroSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-8 w-48 bg-gray-200 rounded-lg mx-auto mb-3" />
      <div className="h-4 w-32 bg-gray-100 rounded mx-auto mb-6" />
      <div className="flex justify-center gap-3">
        <div className="h-11 w-40 bg-gray-200 rounded-xl" />
        <div className="h-11 w-36 bg-gray-100 rounded-xl" />
      </div>
    </div>
  );
}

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

// ─── Card de produto ──────────────────────────────────────────────────────────

function ProductCard({
  produto,
  lojaSlug,
}: {
  produto: Product;
  lojaSlug: string;
}) {
  const imagem = produto.images?.[0];
  const semEstoque = produto.stock === 0;

  return (
    <Link
      href={`/${lojaSlug}/produtos/${produto.slug}`}
      className="group bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300 block border border-gray-100"
    >
      <div className="aspect-square bg-gray-100 overflow-hidden">
        {imagem ? (
          <img
            src={imagem}
            alt={produto.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="size-12">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            </svg>
          </div>
        )}
      </div>

      <div className="p-4">
        <p className="text-sm font-semibold text-gray-900 truncate leading-snug">{produto.name}</p>
        <p className="mt-1 text-xl font-bold text-orange-600">{formatBRL(produto.price)}</p>
        {semEstoque && (
          <span className="mt-2 inline-block text-xs text-red-500 font-medium">Sem estoque</span>
        )}
        <span className="mt-3 flex items-center justify-center w-full py-2 rounded-lg bg-orange-500 group-hover:bg-orange-600 text-white text-xs font-semibold transition-colors">
          Ver produto
        </span>
      </div>
    </Link>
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

// ─── Página ───────────────────────────────────────────────────────────────────

export default function LojaPublicaPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [loja, setLoja] = useState<Tenant | null>(null);
  const [produtos, setProdutos] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [modalAvaliacaoAberto, setModalAvaliacaoAberto] = useState(false);
  const [refreshReviews, setRefreshReviews] = useState(0);

  useEffect(() => {
    if (!slug) return;

    async function carregarLoja() {
      try {
        const [lojaData, produtosData] = await Promise.all([
          getInfoLoja(slug),
          listarProdutosPublicos(slug, { per_page: 8 }),
        ]);
        setLoja(lojaData);
        setProdutos(produtosData.data);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    carregarLoja();
  }, [slug]);

  if (!loading && notFound) return <LojaNotFound />;

  const whatsappUrl = loja?.whatsapp
    ? `https://wa.me/${loja.whatsapp}`
    : null;

  const instagramUrl = loja?.instagram
    ? `https://instagram.com/${loja.instagram.replace('@', '')}`
    : null;

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-[#1E1B4B] via-[#312e81] to-[#4C1D95] overflow-hidden">
        {/* Bandeirinhas decorativas */}
        <Bandeirinhas />
        
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
          {loading ? (
            <HeroSkeleton />
          ) : (
            <>
              {/* Tagline da feira */}
              <p className="text-[#FACC15] text-sm font-semibold mb-6 uppercase tracking-wide">
                A Feira da Madrugada agora online
              </p>

              {/* Avatar inicial da loja */}
              <div className="mx-auto mb-5 w-20 h-20 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white text-3xl font-bold shadow-lg ring-4 ring-white/20">
                {loja?.name?.charAt(0).toUpperCase() ?? '?'}
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight mb-4">
                {loja?.name}
              </h1>

              {loja?.instagram && (
                <a
                  href={instagramUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-2 text-sm text-white/80 hover:text-white transition-colors"
                >
                  <IconInstagram className="size-4" />
                  {loja.instagram.startsWith('@') ? loja.instagram : `@${loja.instagram}`}
                </a>
              )}

              {/* CTAs */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/${slug}/produtos`}
                  className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors shadow-md"
                >
                  Ver catálogo completo
                  <IconArrowRight className="size-4" />
                </Link>

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors shadow-md"
                  >
                    <IconWhatsApp className="size-5" />
                    Falar no WhatsApp
                  </a>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Produtos em destaque */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Produtos em destaque</h2>
          {!loading && produtos.length > 0 && (
            <Link
              href={`/${slug}/produtos`}
              className="text-sm text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-1 transition-colors"
            >
              Ver todos
              <IconArrowRight className="size-4" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : produtos.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">📦</p>
            <p className="text-sm">Nenhum produto disponível ainda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {produtos.map((produto) => (
              <ProductCard
                key={produto.id}
                produto={produto}
                lojaSlug={slug}
              />
            ))}
          </div>
        )}

        {/* CTA ver catálogo */}
        {!loading && produtos.length > 0 && (
          <div className="mt-10 text-center">
            <Link
              href={`/${slug}/produtos`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700 border-2 border-orange-300 hover:border-orange-400 bg-orange-50 hover:bg-orange-100 px-6 py-3 rounded-xl transition-all"
            >
              Ver catálogo completo
              <IconArrowRight className="size-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Seção de reviews */}
      <ReviewSection 
        slug={slug} 
        tenant={loja}
        onAvaliarClick={() => setModalAvaliacaoAberto(true)}
      />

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
