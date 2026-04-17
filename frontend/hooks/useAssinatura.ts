'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import type { Subscription } from '@/types';
import { getAssinatura, assinar } from '@/services/modules/assinatura';

export interface UseAssinaturaReturn {
  assinatura: Subscription | null;
  loading: boolean;
  error: string | null;
  upgrading: boolean;
  clearError: () => void;
  reload: () => Promise<void>;
  handleUpgrade: () => Promise<void>;
}

export function useAssinatura(): UseAssinaturaReturn {
  const [assinatura, setAssinatura] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAssinatura();
      setAssinatura(data);
    } catch {
      setError('Não foi possível carregar os dados da assinatura.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleUpgrade = async (): Promise<void> => {
    if (!assinatura || assinatura.plan === 'plus') return;

    setUpgrading(true);
    setError(null);

    try {
      const result = await assinar('plus');
      window.location.href = result.init_point;
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(
        axiosErr.response?.data?.message ?? 'Erro ao iniciar upgrade. Tente novamente.',
      );
      setUpgrading(false);
    }
  };

  return {
    assinatura,
    loading,
    error,
    upgrading,
    clearError: () => setError(null),
    reload,
    handleUpgrade,
  };
}
