'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Tenant } from '@/types';
import { getInfoLoja } from '@/services/lojaPublica';
import CartFloat from '@/components/loja/CartFloat';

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
    <div className="min-h-screen bg-white">
      {/* Conteúdo */}
      {children}

      {/* Carrinho flutuante — renderizado apenas quando há itens */}
      <CartFloat lojaSlug={slug} tenant={loja} />
    </div>
  );
}
