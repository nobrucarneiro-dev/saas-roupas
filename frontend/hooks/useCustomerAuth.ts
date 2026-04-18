'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Customer } from '@/types';
import {
  getCustomerMe,
  customerLogin,
  customerRegistro,
  customerLogout,
  type CustomerLoginForm,
  type CustomerRegistroForm,
} from '@/services/customerAuth';

export function useCustomerAuth(lojaSlug: string) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  // Carregar customer logado ao montar
  useEffect(() => {
    async function verificarAuth() {
      setLoading(true);
      try {
        const customerData = await getCustomerMe(lojaSlug);
        if (customerData) {
          setCustomer(customerData);
          setIsLoggedIn(true);
        }
      } catch {
        setCustomer(null);
        setIsLoggedIn(false);
      } finally {
        setLoading(false);
      }
    }

    verificarAuth();
  }, [lojaSlug]);

  const login = useCallback(
    async (dados: CustomerLoginForm) => {
      const customerData = await customerLogin(lojaSlug, dados);
      setCustomer(customerData);
      setIsLoggedIn(true);
      return customerData;
    },
    [lojaSlug],
  );

  const registro = useCallback(
    async (dados: CustomerRegistroForm) => {
      const customerData = await customerRegistro(lojaSlug, dados);
      setCustomer(customerData);
      setIsLoggedIn(true);
      return customerData;
    },
    [lojaSlug],
  );

  const logout = useCallback(async () => {
    await customerLogout(lojaSlug);
    setCustomer(null);
    setIsLoggedIn(false);
  }, [lojaSlug]);

  return {
    customer,
    isLoggedIn,
    loading,
    login,
    registro,
    logout,
  };
}
