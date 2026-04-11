'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';

const WHATSAPP_STORAGE_KEYS = ['tenant_whatsapp', 'loja_whatsapp', 'whatsapp'];

function sanitizeWhatsapp(value: string | null): string | null {
  if (!value) return null;
  const onlyDigits = value.replace(/\D/g, '');
  return onlyDigits.length >= 10 ? onlyDigits : null;
}

function getWhatsappFromStorage(): string | null {
  if (typeof window === 'undefined') return null;

  for (const key of WHATSAPP_STORAGE_KEYS) {
    try {
      const stored = localStorage.getItem(key);
      const normalized = sanitizeWhatsapp(stored);
      if (normalized) return normalized;
    } catch {
      // ignora erros de acesso ao localStorage
    }
  }

  return null;
}

export default function PedidoErroPage() {
  const params = useParams();
  const searchParams = useSearchParams();

  const id = params.id as string;

  const whatsappLink = useMemo(() => {
    const fromQuery = sanitizeWhatsapp(searchParams.get('whatsapp'));
    const phone = fromQuery ?? getWhatsappFromStorage();
    return phone ? `https://wa.me/${phone}` : null;
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-2xl">
          ❌
        </div>

        <h1 className="text-2xl font-bold text-gray-900">Não foi possível processar o pagamento.</h1>

        <div className="mt-7 space-y-3">
          <Link
            href={`/painel/pedidos/${id}`}
            className="inline-flex w-full items-center justify-center px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
          >
            Tentar novamente
          </Link>

          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center px-4 py-2.5 rounded-lg border border-[#25D366] text-[#25D366] hover:bg-green-50 text-sm font-medium transition-colors"
            >
              Falar no WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
