'use client';

import { useState } from 'react';
import { iniciarCheckout } from '@/services/modules/checkout';
import type { AxiosError } from 'axios';

export interface UseCheckoutReturn {
  loading: boolean;
  error: string | null;
  clearError: () => void;
  gerarLinkPagamento: (pedidoId: string) => Promise<void>;
}

export function useCheckout(): UseCheckoutReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const gerarLinkPagamento = async (pedidoId: string): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const checkout = await iniciarCheckout(pedidoId);
      window.location.href = checkout.checkout_url;
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(
        axiosErr.response?.data?.message ??
          'Não foi possível gerar o link de pagamento. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    clearError: () => setError(null),
    gerarLinkPagamento,
  };
}
