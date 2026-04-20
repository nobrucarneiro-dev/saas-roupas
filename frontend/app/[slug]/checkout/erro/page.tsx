'use client';

import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';

function IconXCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default function CheckoutErroPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const lojaSlug = params?.slug as string;
  const orderId = searchParams?.get('order_id');

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-100 mb-6">
          <IconXCircle className="size-12 text-red-600" />
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          Pagamento não aprovado
        </h1>

        <p className="text-gray-600 mb-8">
          Houve um problema ao processar seu pagamento. Você pode tentar novamente ou escolher outra forma de pagamento.
        </p>

        <div className="flex flex-col gap-3">
          <Link
            href={`/${lojaSlug}/checkout`}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors"
          >
            Tentar novamente
          </Link>
          <Link
            href={`/${lojaSlug}`}
            className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
          >
            Voltar para a loja
          </Link>
        </div>
      </div>
    </div>
  );
}
