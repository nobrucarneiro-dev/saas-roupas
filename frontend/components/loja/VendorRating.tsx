'use client';

import { useEffect, useState } from 'react';
import type { Review } from '@/types';
import { listarReviews } from '@/services/lojaPublica';

interface VendorRatingProps {
  slug: string;
}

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

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <IconStar key={star} filled={star <= rating} />
      ))}
    </div>
  );
}

export function VendorRating({ slug }: VendorRatingProps) {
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

  if (loading || totalReviews === 0) return null;

  // Calcula a média e distribuição
  const mediaRating = reviews.length > 0
    ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
    : 0;

  // Conta quantas avaliações de cada nota
  const distribuicao = [5, 4, 3, 2, 1].map((estrela) => {
    const count = reviews.filter((r) => r.rating === estrela).length;
    const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { estrela, count, percent };
  });

  return (
    <section className="bg-gray-50 border-y border-gray-200 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">
          Avaliação do Vendedor
        </h2>

        <div className="bg-white rounded-xl border border-gray-200 p-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Score geral */}
            <div className="flex flex-col items-center justify-center text-center border-r border-gray-200 pr-8">
              <div className="text-6xl font-bold text-gray-900 mb-2">
                {mediaRating.toFixed(1)}
              </div>
              <Stars rating={Math.round(mediaRating)} />
              <p className="text-sm text-gray-500 mt-3">
                Baseado em <strong>{totalReviews}</strong> {totalReviews === 1 ? 'avaliação' : 'avaliações'} de clientes
              </p>
            </div>

            {/* Distribuição de estrelas */}
            <div className="space-y-3">
              {distribuicao.map(({ estrela, count, percent }) => (
                <div key={estrela} className="flex items-center gap-3">
                  <div className="flex items-center gap-1 w-12">
                    <span className="text-sm font-medium text-gray-700">{estrela}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-4 text-yellow-400">
                      <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 rounded-full transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-medium text-gray-600 w-12 text-right">
                    {percent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
