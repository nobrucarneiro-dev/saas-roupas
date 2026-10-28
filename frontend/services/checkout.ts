import api from './api';
import type { ApiResponse } from '@/types';

export interface CheckoutItem {
  product_id: string;
  quantity: number;
  variant_id?: string;
  size?: string;
  color?: string;
}

export interface CriarPreferenciaPayload {
  items: CheckoutItem[];
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  
  // Dados de frete
  shipping_method?: string;
  shipping_service?: string;
  shipping_cost?: number;
  shipping_delivery_days?: number;
  shipping_company?: string;
  
  // Endereço de entrega
  shipping_cep: string;
  shipping_rua: string;
  shipping_numero: string;
  shipping_complemento?: string;
  shipping_bairro: string;
  shipping_cidade: string;
  shipping_estado: string;
  tracking_source?: string;
  tracking_visitor_id?: string;
  payment_method?: 'pix' | 'checkout';
}

export interface PreferenciaMercadoPago {
  payment_type?: 'pix';
  init_point?: string;
  sandbox_init_point?: string;
  preference_id: string;
  order_id: string;
  payment_id?: string;
  qr_code?: string;
  qr_code_base64?: string | null;
  ticket_url?: string | null;
  expires_at?: string;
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
