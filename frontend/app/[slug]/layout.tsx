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
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href={`/${slug}`} className="font-bold text-gray-900 text-lg truncate">
            {loja?.name ?? slug}
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <Link
              href={`/${slug}`}
              className="px-3 py-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors font-medium"
            >
              Início
            </Link>
            <Link
              href={`/${slug}/produtos`}
              className="px-3 py-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors font-medium"
            >
              Catálogo
            </Link>
          </nav>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          {/* Badge de segurança */}
          <SecurityBadge />
          
          <p className="text-sm text-gray-400 text-center">
            Loja criada com{' '}
            <span className="text-gray-600 font-medium">SaaS Brás</span>
          </p>
        </div>
      </footer>

      {/* Carrinho flutuante — renderizado apenas quando há itens */}
      <CartFloat lojaSlug={slug} whatsapp={loja?.whatsapp} />
    </div>
  );
}
