'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCarrinho } from '@/hooks/useCarrinho';

function IconClock({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default function CheckoutPendentePage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { limparCarrinho } = useCarrinho(slug);

  // Limpar carrinho quando pagamento estiver pendente (pedido foi criado)
  useEffect(() => {
    limparCarrinho();
  }, [limparCarrinho]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center size-20 rounded-full bg-yellow-100 text-yellow-600 mb-6">
          <IconClock className="size-12" />
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-3">Pagamento pendente</h1>
        
        <p className="text-gray-600 mb-8">
          Seu pagamento está sendo processado. Você receberá uma confirmação assim que for aprovado.
        </p>

        <div className="space-y-3">
          <Link
            href={`/${slug}`}
            className="block w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors"
          >
            Voltar para a loja
          </Link>
          <Link
            href={`/${slug}/produtos`}
            className="block w-full py-3 bg-white hover:bg-gray-50 text-gray-700 font-semibold rounded-xl border border-gray-300 transition-colors"
          >
            Continuar comprando
          </Link>
        </div>
      </div>
    </div>
  );
}
