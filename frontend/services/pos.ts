import api from './api';
import type { ApiResponse, Order, Product } from '@/types';

export async function buscarProdutosPdv(search = '', barcode = ''): Promise<Product[]> {
  const response = await api.get<ApiResponse<Product[]>>('/api/painel/pdv/produtos', {
    params: { ...(search ? { search } : {}), ...(barcode ? { barcode } : {}) },
  });
  return response.data.data;
}

export interface PosSalePayload {
  customer_name?: string;
  customer_phone?: string;
  payment_method: 'cash' | 'pix' | 'credit_card' | 'debit_card' | 'other';
  discount: number;
  items: Array<{
    product_id: string;
    variant_id?: string;
    size?: string | null;
    color?: string | null;
    quantity: number;
  }>;
}

export async function finalizarVendaPdv(payload: PosSalePayload): Promise<Order> {
  const response = await api.post<ApiResponse<Order>>('/api/painel/pdv/vendas', payload);
  return response.data.data;
}
