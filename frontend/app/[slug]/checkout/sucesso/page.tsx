'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCarrinho } from '@/hooks/useCarrinho';

function IconCheck({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default function CheckoutSucessoPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { limparCarrinho } = useCarrinho(slug);

  // Limpar carrinho quando chegar na página de sucesso
  useEffect(() => {
    limparCarrinho();
  }, [limparCarrinho]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center size-20 rounded-full bg-green-100 text-green-600 mb-6">
          <IconCheck className="size-12" />
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-3">Pagamento aprovado!</h1>
        
        <p className="text-gray-600 mb-8">
          Seu pedido foi confirmado e você receberá as informações de entrega por e-mail e WhatsApp.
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
