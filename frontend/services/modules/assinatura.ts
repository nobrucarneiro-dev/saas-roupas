import apiClient from '@/services/apiClient';
import type { ApiResponse, Subscription } from '@/types';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface AssinarRequest {
  plan: 'plus';
}

export interface AssinarResponse {
  subscription_id: string;
  mp_preapproval_id: string;
  init_point: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export async function getAssinatura(): Promise<Subscription> {
  const response = await apiClient.get<ApiResponse<Subscription>>('/api/painel/assinatura');
  return response.data.data;
}

export async function assinar(plan: 'plus'): Promise<AssinarResponse> {
  const body: AssinarRequest = { plan };
  const response = await apiClient.post<ApiResponse<AssinarResponse>>(
    '/api/painel/assinatura',
    body,
  );
  return response.data.data;
}
