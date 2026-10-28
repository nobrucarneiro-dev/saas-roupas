'use client';

import { useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useCarrinho } from '@/hooks/useCarrinho';
import Link from 'next/link';

function IconCheckCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default function CheckoutSucessoPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const lojaSlug = params?.slug as string;
  const orderId = searchParams?.get('order_id');

  const { limparCarrinho } = useCarrinho(lojaSlug);
  const limpezaExecutada = useRef(false);

  useEffect(() => {
    if (!limpezaExecutada.current) {
      limpezaExecutada.current = true;
      limparCarrinho();
    }
  }, [limparCarrinho]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-6">
          <IconCheckCircle className="size-12 text-green-600" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          Pagamento confirmado!
        </h1>

        <p className="text-gray-600 mb-8">
          Seu pedido foi recebido e está sendo processado. Você receberá atualizações no seu email.
        </p>

        {orderId && (
          <div className="bg-gray-50 rounded-lg p-4 mb-8">
            <p className="text-sm text-gray-500 mb-1">Número do pedido:</p>
            <p className="font-mono text-sm font-semibold text-gray-900">
              {orderId}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <Link
            href="/cliente/pedidos"
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors"
          >
            Acompanhar meu pedido pelo telefone
          </Link>
          <Link href={`/${lojaSlug}`} className="w-full py-3 border border-gray-300 text-gray-700 font-medium rounded-lg transition-colors">
            Voltar para a loja
          </Link>
        </div>
      </div>
    </div>
  );
}
