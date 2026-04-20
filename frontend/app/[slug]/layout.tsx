'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Tenant } from '@/types';
import { getInfoLoja } from '@/services/lojaPublica';
import CartFloat from '@/components/loja/CartFloat';
import { SecurityBadge } from '@/components/loja/SecurityBadge';

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function LojaPublicaLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const slug = params?.slug as string;

  const [loja, setLoja] = useState<Tenant | null>(null);

  useEffect(() => {
    if (!slug) return;
    getInfoLoja(slug)
      .then(setLoja)
      .catch(() => {});
  }, [slug]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#1E1B4B] to-[#4C1D95] sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href={`/${slug}`} className="font-bold text-white text-xl truncate">
            {loja?.name ?? slug}
          </Link>

          <nav className="flex items-center gap-2 text-sm">
            <Link
              href={`/${slug}`}
              className="px-4 py-2 rounded-lg text-white hover:text-yellow-400 transition-colors font-medium"
            >
              Início
            </Link>
            <Link
              href={`/${slug}/produtos`}
              className="px-4 py-2 rounded-lg text-white hover:text-yellow-400 transition-colors font-medium"
            >
              Catálogo
            </Link>
          </nav>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[#F8FAFC] border-t border-gray-200 py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          {/* Badge de segurança */}
          <SecurityBadge />
          
          <div className="text-center">
            <p className="text-sm text-gray-400">
              Loja criada com{' '}
              <a href="https://feirafy.com.br" target="_blank" rel="noopener noreferrer" className="text-gray-700 font-semibold hover:text-orange-600 transition-colors">
                Feirafy
              </a>{' '}
              — A Feira da Madrugada agora online
            </p>
          </div>
        </div>
      </footer>

      {/* Carrinho flutuante — renderizado apenas quando há itens */}
      <CartFloat lojaSlug={slug} tenant={loja} />
    </div>
  );
}
