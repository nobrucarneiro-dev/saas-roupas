'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Tenant } from '@/types';
import { useCarrinho } from '@/hooks/useCarrinho';

interface CatalogHeaderProps {
  loja: Tenant | null;
  lojaSlug: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  hideSearch?: boolean;
}

function IconBag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 8.25h10.5l.75 12H6l.75-12Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V6.75a3 3 0 0 1 6 0V9" />
    </svg>
  );
}

function IconSearch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path strokeLinecap="round" d="m16 16 4.25 4.25" />
    </svg>
  );
}

function IconUser({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className}>
      <circle cx="12" cy="8" r="3.25" />
      <path strokeLinecap="round" d="M5.75 20c.55-3.45 2.65-5.25 6.25-5.25s5.7 1.8 6.25 5.25" />
    </svg>
  );
}

function IconMenu({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className}>
      <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function IconX({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className}>
      <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export default function CatalogHeader({ loja, lojaSlug, searchQuery = '', onSearchChange, hideSearch = false }: CatalogHeaderProps) {
  const [menuAberto, setMenuAberto] = useState(false);
  const { totalItens } = useCarrinho(lojaSlug);
  const nome = loja?.name || 'Vitrine Feirafy';
  const partesNome = nome.split(' ');
  const primeiroNome = partesNome.shift();

  return (
    <>
      <div className="bg-[#171717] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white sm:text-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-5 text-center">
          <span>Frete grátis acima de R$ 500</span>
          <span className="hidden text-white/35 sm:inline">•</span>
          <span className="hidden sm:inline">Até 12x no cartão</span>
          <span className="hidden text-white/35 lg:inline">•</span>
          <span className="hidden lg:inline">Compra protegida</span>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-20 items-center gap-4 lg:gap-8">
            <Link href={`/${lojaSlug}`} className="flex min-w-0 items-center gap-3" aria-label={`Ir para a página inicial de ${nome}`}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#D8EDDE] text-[#24442d]">
                <IconBag className="size-5" />
              </span>
              <span className="hidden truncate text-lg font-extrabold tracking-[-0.035em] text-[#171717] sm:block">
                {primeiroNome}{' '}
                {partesNome.length > 0 && <span className="text-[#6e9d7b]">{partesNome.join(' ')}</span>}
              </span>
            </Link>

            {!hideSearch && (
              <label className="relative hidden flex-1 md:block">
                <span className="sr-only">Buscar produtos</span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => onSearchChange?.(event.target.value)}
                  placeholder="Encontre camisetas, calças, vestidos..."
                  className="h-11 w-full rounded-xl border border-[#e5e7e5] bg-[#f7f8f7] pl-4 pr-11 text-sm text-[#171717] outline-none transition focus:border-[#91b99c] focus:bg-white focus:ring-4 focus:ring-[#D8EDDE]/60"
                />
                <IconSearch className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#6b706c]" />
              </label>
            )}

            <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Navegação principal">
              <Link href={`/${lojaSlug}/entrar`} className="flex size-11 items-center justify-center rounded-full text-[#333] transition hover:bg-[#f1f7f2] hover:text-[#568164]" aria-label="Minha conta">
                <IconUser className="size-5" />
              </Link>
              <Link href={`/${lojaSlug}/checkout`} className="relative flex size-11 items-center justify-center rounded-full text-[#333] transition hover:bg-[#f1f7f2] hover:text-[#568164]" aria-label={`Carrinho com ${totalItens} itens`}>
                <IconBag className="size-5" />
                {totalItens > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[#171717] px-1 text-[9px] font-bold text-white">
                    {totalItens > 99 ? '99+' : totalItens}
                  </span>
                )}
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setMenuAberto((aberto) => !aberto)}
              className="ml-auto flex size-11 items-center justify-center rounded-full text-[#333] hover:bg-[#f1f7f2] md:hidden"
              aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuAberto}
            >
              {menuAberto ? <IconX className="size-5" /> : <IconMenu className="size-5" />}
            </button>
          </div>

          {!hideSearch && (
            <label className="relative block pb-4 md:hidden">
              <span className="sr-only">Buscar produtos</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange?.(event.target.value)}
                placeholder="Buscar na loja..."
                className="h-11 w-full rounded-xl border border-[#e5e7e5] bg-[#f7f8f7] pl-4 pr-11 text-sm outline-none focus:border-[#91b99c] focus:bg-white focus:ring-4 focus:ring-[#D8EDDE]/60"
              />
              <IconSearch className="pointer-events-none absolute right-4 top-[22px] size-4 -translate-y-1/2 text-[#6b706c]" />
            </label>
          )}
        </div>

        {menuAberto && (
          <div className="border-t border-black/5 bg-white px-4 py-3 md:hidden">
            <div className="mx-auto grid max-w-7xl gap-1">
              <Link href={`/${lojaSlug}`} onClick={() => setMenuAberto(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-[#333] hover:bg-[#f1f7f2]">Início</Link>
              <Link href={`/${lojaSlug}/entrar`} onClick={() => setMenuAberto(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-[#333] hover:bg-[#f1f7f2]">Minha conta</Link>
              <Link href={`/${lojaSlug}/checkout`} onClick={() => setMenuAberto(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-[#333] hover:bg-[#f1f7f2]">Carrinho ({totalItens})</Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
