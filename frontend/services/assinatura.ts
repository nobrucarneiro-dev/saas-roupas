import api from './api';
import type { ApiResponse, Subscription } from '@/types';

export async function getAssinatura(): Promise<Subscription> {
  const response = await api.get<ApiResponse<Subscription>>('/api/painel/assinatura');
  return response.data.data;
}
