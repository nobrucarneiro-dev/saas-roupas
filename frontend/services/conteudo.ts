import api from './api';
import type { ApiResponse } from '@/types';

export interface GerarConteudoRequest {
  product_id: string;
  tipo: 'post_instagram' | 'story' | 'anuncio_meta';
  tom: 'divertido' | 'profissional' | 'urgente' | 'informativo';
}

export interface GerarConteudoResponse {
  legenda: string;
  hashtags: string[];
  copy_anuncio: string;
  cta: string;
}

export async function gerarConteudo(
  dados: GerarConteudoRequest
): Promise<GerarConteudoResponse> {
  const response = await api.post<ApiResponse<GerarConteudoResponse>>(
    '/api/painel/conteudo/gerar',
    dados
  );
  return response.data.data;
}
