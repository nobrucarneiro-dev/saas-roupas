import api from './api';
import type { TenantAdmin, AdminTenantMeta, TenantForm, User } from '@/types';

interface ListarTenantsParams {
  page?: number;
  per_page?: number;
}

export interface ListarTenantsResponse {
  data: TenantAdmin[];
  meta: AdminTenantMeta;
  message: string;
  status: string;
}

export interface ListarUsuariosResponse {
  data: User[];
  meta: AdminTenantMeta;
  message: string;
  status: string;
}

export async function listarTenants(params: ListarTenantsParams = {}): Promise<ListarTenantsResponse> {
  const { data } = await api.get('/api/admin/tenants', { params });
  return data;
}

export async function buscarTenant(id: string): Promise<TenantAdmin> {
  const { data } = await api.get(`/api/admin/tenants/${id}`);
  return data.data;
}

export async function criarTenant(payload: TenantForm): Promise<TenantAdmin> {
  const { data } = await api.post('/api/admin/tenants', payload);
  return data.data;
}

export async function atualizarTenant(id: string, payload: Partial<TenantForm>): Promise<TenantAdmin> {
  const { data } = await api.put(`/api/admin/tenants/${id}`, payload);
  return data.data;
}

export async function alternarStatusTenant(id: string): Promise<TenantAdmin> {
  const { data } = await api.put(`/api/admin/tenants/${id}/status`);
  return data.data;
}

export async function listarUsuariosTenant(tenantId: string): Promise<ListarUsuariosResponse> {
  const { data } = await api.get(`/api/admin/tenants/${tenantId}/usuarios`);
  return data;
}

export async function revogarSessoesUsuario(userId: string): Promise<void> {
  await api.delete(`/api/admin/usuarios/${userId}/sessoes`);
}

export async function convidarTenant(email: string): Promise<void> {
  await api.post('/api/admin/convidar', { email });
}
