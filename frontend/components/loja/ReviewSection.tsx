'use client';

import { useEffect, useState } from 'react';
import type { Review, Tenant } from '@/types';
import { listarReviews } from '@/services/lojaPublica';

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconStar({ filled }: { filled: boolean }) {
  return filled ? (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-5 text-yellow-400">
      <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20" strokeWidth={1.5} stroke="currentColor" className="size-5 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
    </svg>
  );
}

// ─── Estrelas ─────────────────────────────────────────────────────────────────

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <IconStar key={star} filled={star <= rating} />
      ))}
    </div>
  );
}

// ─── Card de review ───────────────────────────────────────────────────────────

function ReviewCard({ review }: { review: Review }) {
  const inicial = review.customer?.name?.charAt(0).toUpperCase() ?? '?';
  
  const dataFormatada = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(review.created_at));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm transition-shadow">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="flex-shrink-0 size-11 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-base">
          {inicial}
        </div>

        {/* Conteúdo */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <p className="font-semibold text-gray-900 text-sm truncate">
              {review.customer?.name ?? 'Cliente'}
            </p>
            <time className="text-xs text-gray-400 whitespace-nowrap">
              {dataFormatada}
            </time>
          </div>

          <Stars rating={review.rating} />

          {review.comment && (
            <p className="mt-2.5 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
              {review.comment}
            </p>
          )}

          {review.product?.name && (
            <p className="mt-2 text-xs text-gray-400">
              Produto: <span className="font-medium text-gray-500">{review.product.name}</span>
            </p>
          )}
        </div>
      </div>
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

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 border-t border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">O que nossos clientes dizem</h2>
          {totalReviews > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {totalReviews} {totalReviews === 1 ? 'avaliação' : 'avaliações'}
            </p>
          )}
        </div>

        {isPlanPlus && onAvaliarClick && (
          <button
            onClick={onAvaliarClick}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Deixar avaliação
          </button>
        )}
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
          <div className="grid gap-4 sm:grid-cols-2">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>

          {isPlanPlus && onAvaliarClick && (
            <div className="mt-6 text-center sm:hidden">
              <button
                onClick={onAvaliarClick}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Deixar avaliação
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
