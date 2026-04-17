import apiClient from '@/services/apiClient';
import type { ApiResponse } from '@/types';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CreateCheckoutRequest {
  pedidoId: string;
}

export interface CheckoutResponse {
  preference_id: string;
  checkout_url: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export async function iniciarCheckout(pedidoId: string): Promise<CheckoutResponse> {
  const response = await apiClient.post<ApiResponse<CheckoutResponse>>(
    `/api/painel/pedidos/${pedidoId}/checkout`,
  );
  return response.data.data;
}
