import api from './api';
import type { ApiResponse } from '@/types';

export interface TrackedLink {
  id: string;
  code: string;
  source: string;
  campaign?: string | null;
  clicks: number;
}

export async function criarLinkRastreavel(productId: string, source: string, campaign?: string): Promise<TrackedLink> {
  const response = await api.post<ApiResponse<TrackedLink>>('/api/painel/links-rastreaveis', {
    product_id: productId,
    source,
    campaign: campaign || undefined,
  });
  return response.data.data;
}
