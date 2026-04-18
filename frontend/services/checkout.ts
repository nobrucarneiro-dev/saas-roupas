import api from './api';
import type { ApiResponse } from '@/types';

export interface CheckoutItem {
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
}

export interface CriarPreferenciaPayload {
  items: CheckoutItem[];
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
}

export interface PreferenciaMercadoPago {
  init_point: string;
  sandbox_init_point?: string;
  preference_id: string;
}

export async function criarPreferenciaMercadoPago(
  slug: string,
  payload: CriarPreferenciaPayload,
): Promise<PreferenciaMercadoPago> {
  const response = await api.post<ApiResponse<PreferenciaMercadoPago>>(
    `/api/${slug}/checkout/criar-preferencia`,
    payload,
  );
  return response.data.data;
}

export interface Endereco {
  id?: string;
  cep: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
}

export async function buscarCep(slug: string, cep: string): Promise<Omit<Endereco, 'numero'>> {
  const response = await api.get<ApiResponse<Omit<Endereco, 'numero'>>>(
    `/api/${slug}/cep/${cep.replace(/\D/g, '')}`,
  );
  return response.data.data;
}

export async function listarEnderecos(slug: string): Promise<Endereco[]> {
  const response = await api.get<ApiResponse<Endereco[]>>(
    `/api/${slug}/minha-conta/enderecos`,
  );
  return response.data.data;
}

export async function salvarEndereco(slug: string, endereco: Endereco): Promise<Endereco> {
  const response = await api.post<ApiResponse<Endereco>>(
    `/api/${slug}/minha-conta/enderecos`,
    endereco,
  );
  return response.data.data;
}
