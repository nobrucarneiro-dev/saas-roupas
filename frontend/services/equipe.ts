import api from './api';
import type { ApiResponse, User, Invitation, ConvidarMembroForm } from '@/types';

export interface EquipeResponse {
  data: any;
  membros: User[];
  convites_pendentes: Invitation[];
}

export async function listarEquipe(): Promise<EquipeResponse> {
  const response = await api.get<ApiResponse<EquipeResponse>>('/api/painel/equipe');
  return response.data.data;
}

export async function convidarMembro(data: ConvidarMembroForm): Promise<Invitation> {
  const response = await api.post<ApiResponse<Invitation>>('/api/painel/equipe/convidar', data);
  return response.data.data;
}

export async function removerMembro(id: string): Promise<void> {
  await api.delete(`/api/painel/equipe/${id}`);
}
