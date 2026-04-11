import api from './api';
import type { ApiResponse, Subscription } from '@/types';

export async function getAssinatura(): Promise<Subscription> {
  const response = await api.get<ApiResponse<Subscription>>('/api/painel/assinatura');
  return response.data.data;
}

export interface AssinarResponse {
  subscription_id: string;
  mp_preapproval_id: string;
  init_point: string;
}

export async function assinar(plan: 'plus'): Promise<AssinarResponse> {
  const response = await api.post<ApiResponse<AssinarResponse>>(
    '/api/painel/assinatura',
    { plan }
  );
  return response.data.data;
}
