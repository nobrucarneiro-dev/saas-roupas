import api from './api';
import type { Product, PaginatedResponse, ApiResponse } from '@/types';

export interface ListarProdutosParams {
  page?: number;
  per_page?: number;
}

export async function listarProdutos(
  params: ListarProdutosParams = {},
): Promise<PaginatedResponse<Product>> {
  const { page = 1, per_page = 15 } = params;
  const response = await api.get<PaginatedResponse<Product>>('/api/painel/produtos', {
    params: { page, per_page },
  });
  return response.data;
}

export async function buscarProduto(id: string): Promise<Product> {
  const response = await api.get<ApiResponse<Product>>(`/api/painel/produtos/${id}`);
  return response.data.data;
}

export async function criarProduto(
  data: Omit<Product, 'id' | 'tenant_id' | 'slug' | 'created_at' | 'updated_at'>,
): Promise<Product> {
  const response = await api.post<ApiResponse<Product>>('/api/painel/produtos', data);
  return response.data.data;
}

export async function atualizarProduto(
  id: string,
  data: Partial<Omit<Product, 'id' | 'tenant_id' | 'slug' | 'created_at' | 'updated_at'>>,
): Promise<Product> {
  const response = await api.put<ApiResponse<Product>>(`/api/painel/produtos/${id}`, data);
  return response.data.data;
}

export async function deletarProduto(id: string): Promise<void> {
  await api.delete(`/api/painel/produtos/${id}`);
}

export async function toggleAtivoProduto(produto: Product): Promise<Product> {
  return atualizarProduto(produto.id, { active: !produto.active });
}

export async function duplicarProduto(id: string): Promise<Product> {
  const response = await api.post<ApiResponse<Product>>(`/api/painel/produtos/${id}/duplicar`);
  return response.data.data;
}

export async function reporEstoque(id: string, variantId?: string, amount = 1): Promise<Product> {
  const response = await api.post<ApiResponse<Product>>(`/api/painel/produtos/${id}/repor-estoque`, {
    amount,
    variant_id: variantId,
  });
  return response.data.data;
}

export async function uploadImagem(file: File, imagensExistentes: string[] = []): Promise<string> {
  const formData = new FormData();
  formData.append('imagem', file);
  imagensExistentes.forEach((url) => formData.append('produto_images[]', url));

  const response = await api.post<ApiResponse<{ url: string }>>(
    '/api/painel/imagens',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );

  return response.data.data.url;
}
