'use client';

import { useEffect, useState } from 'react';
import type { Review } from '@/types';
import { listarReviews } from '@/services/lojaPublica';

interface VendorRatingWithReviewsProps {
  slug: string;
  onAvaliarClick?: () => void;
}

const AVATAR_COLORS = [
  { bg: 'bg-orange-100', text: 'text-orange-700' },
  { bg: 'bg-violet-100', text: 'text-violet-700' },
  { bg: 'bg-cyan-100', text: 'text-cyan-700' },
  { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  { bg: 'bg-red-100', text: 'text-red-700' },
  { bg: 'bg-amber-100', text: 'text-amber-700' },
  { bg: 'bg-blue-100', text: 'text-blue-700' },
];

function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

function tempoRelativo(dateStr: string): string {
  const dias = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 30) return `há ${dias} dias`;
  if (dias < 60) return 'há 1 mês';
  return `há ${Math.floor(dias / 30)} meses`;
}

function IconStar({ filled }: { filled: boolean }) {
  return filled ? (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-4 text-yellow-400">
      <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
    </svg>
  ) : (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20" strokeWidth={1.5} stroke="currentColor" className="size-4 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
    </svg>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <IconStar key={star} filled={star <= rating} />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const nome = review.customer?.name ?? 'Cliente';
  const inicial = nome.charAt(0).toUpperCase();
  const cor = getAvatarColor(nome);

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-[#e2e7e3] bg-white p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(30,45,34,0.06)]">
      <div className="flex items-start gap-2.5">
        <div className={`flex-shrink-0 size-9 rounded-full ${cor.bg} ${cor.text} flex items-center justify-center font-bold text-sm`}>
          {inicial}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm truncate">{nome}</p>
          <p className="text-xs text-gray-400">{tempoRelativo(review.created_at)}</p>
        </div>
        <Stars rating={review.rating} />
      </div>
      {review.comment && (
        <p className="line-clamp-3 text-sm leading-relaxed text-[#626963]">
          {review.comment}
        </p>
      )}
    </article>
  );
}

export function VendorRatingWithReviews({ slug, onAvaliarClick }: VendorRatingWithReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    if (!slug) return;

    async function carregar() {
      try {
        const data = await listarReviews(slug, { per_page: 100 });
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

  if (loading) {
    return (
      <section className="border-y border-[#e8ebe8] bg-[#f7f9f7] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 w-64 bg-gray-200 rounded mb-8 mx-auto" />
            <div className="grid lg:grid-cols-[380px_1fr] gap-8">
              <div className="h-96 bg-gray-200 rounded-xl" />
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="h-40 bg-gray-200 rounded-xl" />
                  <div className="h-40 bg-gray-200 rounded-xl" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (reviews.length === 0) return null;

  const mediaRating = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;

  const distribuicao = [5, 4, 3, 2, 1].map((estrela) => {
    const count = reviews.filter((r) => Math.round(r.rating) === estrela).length;
    const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { estrela, percent };
  });

  return (
    <section className="border-y border-[#e8ebe8] bg-[#f7f9f7] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 text-center">
          <span className="mb-3 inline-block text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e9d7b]">Experiências reais</span>
          <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-[#202220] sm:text-3xl">
            O que nossos clientes dizem
          </h2>
          <p className="text-sm text-[#6d746e]">
            Veja os depoimentos de quem já comprou na {slug}
          </p>
        </div>

        {/* Grid principal: score (esq) + reviews (dir) */}
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* Coluna da esquerda: Score geral */}
          <div className="rounded-2xl border border-[#e2e7e3] bg-white p-6 shadow-[0_8px_30px_rgba(30,45,34,0.04)]">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-gray-900">Avaliação do Vendedor</h3>
              <span className="rounded-full border border-[#d1e6d6] bg-[#f1f8f3] px-2.5 py-1 text-xs font-medium text-[#578263]">
                ✓ Loja verificada
              </span>
            </div>

            <div className="flex flex-col items-center text-center py-4 mb-5">
              <div className="text-5xl font-black text-gray-900 leading-none mb-2">
                {mediaRating.toFixed(1)}
              </div>
              <div className="flex gap-1 mb-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <IconStar key={i} filled={i <= Math.round(mediaRating)} />
                ))}
              </div>
            </div>

            <div className="space-y-2 mb-4">
              {distribuicao.map(({ estrela, percent }) => (
                <div key={estrela} className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-700 w-3 flex-shrink-0">{estrela}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-3 text-yellow-400 flex-shrink-0">
                    <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
                  </svg>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-400 rounded-full transition-all duration-700"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-8 text-right flex-shrink-0">{percent}%</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-500 text-center pt-4 border-t border-gray-100">
              Baseado em <strong className="text-gray-700">{totalReviews.toLocaleString('pt-BR')}</strong> avaliações
            </p>
          </div>

          {/* Coluna da direita: Reviews em grid 2x3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
            {reviews.slice(0, 6).map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </div>
        {onAvaliarClick && (
          <div className="mt-8 text-center">
            <button type="button" onClick={onAvaliarClick} className="rounded-xl bg-[#D8EDDE] px-5 py-3 text-sm font-bold text-[#294b32] transition hover:bg-[#bfdcc7]">
              Avaliar minha experiência
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
