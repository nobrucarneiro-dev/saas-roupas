import api from './apiClient';
import type { ApiResponse } from '@/types';

export interface ShippingOption {
  id: number | string;
  method?: 'pickup' | 'local' | 'arrange' | 'national';
  name: string;
  company: string;
  price: number;
  delivery_time: number;
  custom_delivery_time: number;
  delivery_range: {
    min: number;
    max: number;
  };
  description?: string;
}

export interface CalcularFretePayload {
  destination_cep: string;
  items: {
    product_id: string;
    quantity: number;
  }[];
}

export interface CalcularFreteResponse {
  options: ShippingOption[];
  package: {
    weight: number;
    dimensions: {
      width: number;
      height: number;
      length: number;
    };
  } | null;
}

export async function calcularFrete(
  slug: string,
  payload: CalcularFretePayload,
): Promise<CalcularFreteResponse> {
  const response = await api.post<ApiResponse<CalcularFreteResponse>>(
    `/api/${slug}/calcular-frete`,
    payload,
  );
  return response.data.data;
}
