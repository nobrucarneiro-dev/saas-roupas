import api from './api';
import type { PaginatedResponse } from '@/types';

export interface CustomerSummary {
  name: string;
  phone: string;
  orders_count: number;
  total_spent: number;
  last_order_at: string;
}

export async function listarClientes(search = ''): Promise<PaginatedResponse<CustomerSummary>> {
  const response = await api.get<PaginatedResponse<CustomerSummary>>('/api/painel/clientes', {
    params: search ? { search } : {},
  });
  return response.data;
}
