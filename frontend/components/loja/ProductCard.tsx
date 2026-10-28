'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Product } from '@/types';
import { formatBRL } from '@/lib/formatters';

interface ProductCardProps {
  produto: Product;
  lojaSlug: string;
}

const RENDER_REFERENCE_TIME = Date.now();

function IconHeart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.6} className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.6 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-5-5 5 5-5 5" />
    </svg>
  );
}

function IconImage() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2} className="size-14">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="9" r="1.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m4 17 5-5 3.5 3.5 2-2L20 19" />
    </svg>
  );
}

export default function ProductCard({ produto, lojaSlug }: ProductCardProps) {
  const [favorito, setFavorito] = useState(false);
  const href = `/${lojaSlug}/produtos/${produto.slug}`;
  const imagem = produto.images?.[0];
  const semEstoque = produto.stock === 0;
  const originalPrice = produto.original_price;
  const desconto = originalPrice && originalPrice > produto.price
    ? Math.round(((originalPrice - produto.price) / originalPrice) * 100)
    : 0;
  const criadoEm = produto.created_at ? new Date(produto.created_at).getTime() : 0;
  const isNew = Boolean(produto.is_new) || (criadoEm > 0 && RENDER_REFERENCE_TIME - criadoEm < 45 * 86_400_000);

  return (
    <article className={`group overflow-hidden rounded-2xl border border-[#e8ebe8] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#c7dcca] hover:shadow-[0_18px_45px_rgba(23,23,23,0.08)] ${semEstoque ? 'opacity-80' : ''}`}>
      <div className="relative aspect-[3/4] overflow-hidden bg-[#f4f6f4]">
        <Link href={href} className="block h-full" aria-label={`Ver ${produto.name}`}>
          {imagem ? (
            <img src={imagem} alt={produto.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
          ) : (
            <span className="flex h-full items-center justify-center text-[#b4bab5]"><IconImage /></span>
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        </Link>

        <div className="absolute left-3 top-3 flex flex-col items-start gap-2">
          {semEstoque ? (
            <span className="rounded-md bg-[#e8e8e8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#555]">Esgotado</span>
          ) : isNew ? (
            <span className="rounded-md bg-[#d9edf7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#24566c]">Novidade</span>
          ) : null}
          {desconto > 0 && <span className="rounded-md bg-[#ffd8d8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8a2727]">-{desconto}%</span>}
        </div>

        <button
          type="button"
          onClick={() => setFavorito((atual) => !atual)}
          className={`absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${favorito ? 'text-rose-500' : 'text-[#767b77] hover:text-rose-500'}`}
          aria-label={favorito ? `Remover ${produto.name} dos favoritos` : `Adicionar ${produto.name} aos favoritos`}
          aria-pressed={favorito}
        >
          <IconHeart filled={favorito} />
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <Link href={href}>
          <h3 className="mb-2 min-h-10 text-sm font-semibold leading-5 text-[#242624] transition group-hover:text-[#547b5e] sm:text-[15px]">
            {produto.name}
          </h3>
        </Link>

        <div className="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-lg font-extrabold tracking-tight text-[#171717]">{formatBRL(produto.price)}</span>
          {originalPrice && originalPrice > produto.price && <span className="text-xs text-[#929792] line-through">{formatBRL(originalPrice)}</span>}
          {!semEstoque && <span className="w-full text-[11px] text-[#747974]">ou em até 12x</span>}
        </div>

        <Link
          href={href}
          className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold transition ${semEstoque ? 'bg-[#f0f1f0] text-[#777]' : 'bg-[#D8EDDE] text-[#203d28] hover:bg-[#bcdcc5]'}`}
        >
          {semEstoque ? 'Ver disponibilidade' : 'Escolher tamanho'}
          <IconArrow />
        </Link>
      </div>
    </article>
  );
}
