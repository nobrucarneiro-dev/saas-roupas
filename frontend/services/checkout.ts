import api from './api';
import type { ApiResponse } from '@/types';

export interface CheckoutResponse {
  preference_id: string;
  checkout_url: string;
}

export async function iniciarCheckout(pedidoId: string): Promise<CheckoutResponse> {
  const response = await api.post<ApiResponse<CheckoutResponse>>(
    `/api/painel/pedidos/${pedidoId}/checkout`,
  );
  return response.data.data;
}

