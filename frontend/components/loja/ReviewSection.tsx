'use client';

import { useEffect, useState } from 'react';
import type { Review, Tenant } from '@/types';
import { listarReviews } from '@/services/lojaPublica';

// ─── Cores de avatar ──────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#F97316', '#8B5CF6', '#06B6D4', '#10B981', '#EF4444', '#F59E0B', '#3B82F6'];

function getAvatarColor(name: string): string {
  const index = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

// ─── Distribuição de notas ────────────────────────────────────────────────────

function getDistribution(reviews: Review[]): Record<number, number> {
  // Se não houver reviews, retornar distribuição mock
  if (!reviews || reviews.length === 0) {
    return {
      5: 85,
      4: 12,
      3: 2,
      2: 1,
      1: 0,
    };
  }

  // Calcular distribuição real
  const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach((r) => {
    const rating = Math.round(r.rating);
    if (rating >= 1 && rating <= 5) {
      counts[rating]++;
    }
  });

  // Converter para percentuais
  const total = reviews.length;
  return {
    5: Math.round((counts[5] / total) * 100),
    4: Math.round((counts[4] / total) * 100),
    3: Math.round((counts[3] / total) * 100),
    2: Math.round((counts[2] / total) * 100),
    1: Math.round((counts[1] / total) * 100),
  };
}

// ─── Card de review GRANDE ────────────────────────────────────────────────────

function ReviewCardGrande({ review }: { review: Review }) {
  const nome = review.customer?.name ?? 'Cliente';
  const inicial = nome.charAt(0).toUpperCase();

  const dataFormatada = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(review.created_at));

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3">
      {/* Linha 1: avatar + info + estrelas */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 text-white"
            style={{ backgroundColor: getAvatarColor(nome) }}
          >
            {inicial}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">{nome}</p>
            <p className="text-xs text-gray-400 truncate">{dataFormatada}</p>
          </div>
        </div>
        {/* Estrelas no canto direito */}
        <div className="flex gap-0.5 flex-shrink-0">
          {[1, 2, 3, 4, 5].map((i) => (
            <span key={i} className={`text-base ${i <= review.rating ? 'text-amber-400' : 'text-gray-200'}`}>★</span>
          ))}
        </div>
      </div>
      {/* Texto do review */}
      {review.comment && (
        <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
      )}
      {review.product?.name && (
        <p className="text-xs text-gray-400">
          Produto: <span className="font-medium text-gray-500">{review.product.name}</span>
        </p>
      )}
    </div>
  );
}

// ─── Card de review PEQUENO ───────────────────────────────────────────────────

function ReviewCardPequeno({ review }: { review: Review }) {
  const nome = review.customer?.name ?? 'Cliente';
  const inicial = nome.charAt(0).toUpperCase();
  
  const dataFormatada = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(review.created_at));

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2.5">
      {/* Linha 1: avatar + nome + estrelas numa linha só */}
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 text-white"
          style={{ backgroundColor: getAvatarColor(nome) }}
        >
          {inicial}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <p className="font-semibold text-gray-900 text-xs truncate">{nome}</p>
            {/* Estrelas inline com o nome */}
            <div className="flex gap-0.5 flex-shrink-0">
              {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={`text-xs ${i <= review.rating ? 'text-amber-400' : 'text-gray-200'}`}>★</span>
              ))}
            </div>
          </div>
          <p className="text-xs text-gray-400 truncate">{dataFormatada}</p>
        </div>
      </div>
      {/* Texto */}
      {review.comment && (
        <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{review.comment}</p>
      )}
    </div>
  );
}

// ─── Seção de reviews ─────────────────────────────────────────────────────────

interface ReviewSectionProps {
  slug: string;
  tenant: Tenant | null;
  onAvaliarClick?: () => void;
}

export function ReviewSection({ slug, tenant, onAvaliarClick }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    if (!slug) return;

    async function carregar() {
      try {
        const data = await listarReviews(slug, { per_page: 20 });
        setReviews(data.data);
        setTotalReviews(data.meta.total);
      } catch {
        setReviews([]);
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, [slug]);

  // Se não há reviews aprovados, ocultar seção inteiramente
  if (!loading && reviews.length === 0) {
    return null;
  }

  const isPlanPlus = tenant?.subscription?.plan === 'plus';

  // Calcular nota média
  const meanRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  // Obter distribuição de notas
  const distribution = getDistribution(reviews);

  // Separar reviews em grandes (primeiros 2) e pequenos (próximos 4)
  const reviewsGrandes = reviews.slice(0, 2);
  const reviewsPequenos = reviews.slice(2, 6);

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Título */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900">O que nossos clientes dizem</h2>
          <p className="text-gray-500 mt-2 text-sm">
            Veja os depoimentos de quem já comprou na {tenant?.name ?? slug}
          </p>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
                <div className="flex items-start gap-3">
                  <div className="size-11 rounded-full bg-gray-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-gray-200 rounded" />
                    <div className="h-4 w-24 bg-gray-100 rounded" />
                    <div className="h-16 w-full bg-gray-100 rounded mt-2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Bloco de estatísticas */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
              <div className="flex items-start justify-between mb-6">
                <h3 className="font-bold text-gray-900">Avaliação do Vendedor</h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full border border-green-100">
                  ✓ Loja verificada
                </span>
              </div>

              <div className="flex gap-8 items-center">
                {/* Nota grande */}
                <div className="text-center flex-shrink-0">
                  <p className="text-6xl font-black text-gray-900 leading-none">{meanRating}</p>
                  <div className="flex justify-center gap-0.5 mt-2 mb-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span
                        key={i}
                        className={`text-xl ${i <= Math.round(Number(meanRating)) ? 'text-amber-400' : 'text-gray-200'}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-gray-400">
                    Baseado em <strong className="text-gray-700">{totalReviews.toLocaleString('pt-BR')}</strong> avaliações
                  </p>
                </div>

                {/* Barras de distribuição */}
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const pct = distribution[star] ?? 0;
                    return (
                      <div key={star} className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 w-3 flex-shrink-0">{star}</span>
                        <span className="text-amber-400 text-xs flex-shrink-0">★</span>
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-400 w-8 text-right flex-shrink-0">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Grid 2 colunas — reviews grandes */}
            {reviewsGrandes.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                {reviewsGrandes.map((r) => (
                  <ReviewCardGrande key={r.id} review={r} />
                ))}
              </div>
            )}

            {/* Grid 4 colunas — reviews pequenos */}
            {reviewsPequenos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {reviewsPequenos.map((r) => (
                  <ReviewCardPequeno key={r.id} review={r} />
                ))}
              </div>
            )}

            {/* CTA avaliar */}
            {isPlanPlus && onAvaliarClick && (
              <div className="mt-8 text-center">
                <button
                  onClick={onAvaliarClick}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-colors shadow-md"
                >
                  ⭐ Deixar minha avaliação
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
