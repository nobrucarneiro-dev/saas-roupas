import api from './api';
import type { Tenant, Product, ApiResponse, PaginatedResponse, EventoPublicoForm, Review, ReviewForm } from '@/types';

export async function getInfoLoja(slug: string): Promise<Tenant> {
  const response = await api.get<ApiResponse<Tenant>>(`/api/${slug}`);
  return response.data.data;
}

export interface ListarProdutosPublicosParams {
  page?: number;
  per_page?: number;
  search?: string;
}

export async function listarProdutosPublicos(
  slug: string,
  params: ListarProdutosPublicosParams = {},
): Promise<PaginatedResponse<Product>> {
  const { page = 1, per_page = 8, search } = params;
  const response = await api.get<PaginatedResponse<Product>>(`/api/${slug}/produtos`, {
    params: { page, per_page, ...(search ? { search } : {}) },
  });
  return response.data;
}

export async function getProdutoPublico(slug: string, produtoSlug: string): Promise<Product> {
  const response = await api.get<ApiResponse<Product>>(`/api/${slug}/produtos/${produtoSlug}`);
  return response.data.data;
}

export async function registrarEventoPublico(
  slug: string,
  payload: EventoPublicoForm,
): Promise<void> {
  await api.post(`/api/${slug}/eventos`, payload);
}

export async function registrarPedidoPublico(
  slug: string,
  dados: {
    customer_name: string;
    customer_phone: string;
    items: Array<{ product_id: string; quantity: number; variant_id?: string; size?: string; color?: string }>;
    tracking_source?: string;
  },
): Promise<{ id: string }> {
  const response = await api.post<ApiResponse<{ id: string }>>(`/api/${slug}/pedidos`, dados);
  return response.data.data;
}

export interface ListarReviewsParams {
  page?: number;
  per_page?: number;
}

export async function listarReviews(
  slug: string,
  params: ListarReviewsParams = {},
): Promise<PaginatedResponse<Review>> {
  const { page = 1, per_page = 20 } = params;
  const response = await api.get<PaginatedResponse<Review>>(`/api/${slug}/reviews`, {
    params: { page, per_page },
  });
  return response.data;
}

export async function criarReview(
  slug: string,
  payload: ReviewForm,
): Promise<Review> {
  const response = await api.post<ApiResponse<Review>>(`/api/${slug}/reviews`, payload);
  return response.data.data;
}
