'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import type { User, LoginForm } from '@/types';
import { getMe, login, logout } from '@/services/modules/auth';

export interface UseAuthReturn {
  user: User | null;
  loading: boolean;
  error: string | null;
  loadUser: () => Promise<User | null>;
  signIn: (credentials: LoginForm) => Promise<User>;
  signOut: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser]     = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);

  const loadUser = useCallback(async (): Promise<User | null> => {
    setLoading(true);
    setError(null);
    try {
      const u = await getMe();
      setUser(u);
      return u;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const signIn = async (credentials: LoginForm): Promise<User> => {
    setLoading(true);
    setError(null);
    try {
      const u = await login(credentials);
      setUser(u);
      return u;
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      const msg =
        axiosErr.response?.status === 401
          ? 'E-mail ou senha incorretos.'
          : (axiosErr.response?.data?.message ?? 'Erro ao fazer login.');
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      await logout();
    } finally {
      setUser(null);
      window.location.href = '/login';
    }
  };

  return { user, loading, error, loadUser, signIn, signOut };
}
