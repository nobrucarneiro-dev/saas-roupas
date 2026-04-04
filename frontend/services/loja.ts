import api from './api';
import type { Tenant, ApiResponse, LojaForm } from '@/types';

export async function buscarLoja(): Promise<Tenant> {
  const response = await api.get<ApiResponse<Tenant>>('/api/painel/loja');
  return response.data.data;
}

export async function atualizarLoja(data: LojaForm): Promise<Tenant> {
  const response = await api.put<ApiResponse<Tenant>>('/api/painel/loja', data);
  return response.data.data;
}
