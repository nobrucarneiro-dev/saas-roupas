import api from './api';
import type { Order, OrderStatus, PaginatedResponse, ApiResponse } from '@/types';

export interface ListarPedidosParams {
  page?: number;
  per_page?: number;
  status?: OrderStatus | '';
}

export async function listarPedidos(
  params: ListarPedidosParams = {},
): Promise<PaginatedResponse<Order>> {
  const { page = 1, per_page = 15, status } = params;
  const response = await api.get<PaginatedResponse<Order>>('/api/painel/pedidos', {
    params: {
      page,
      per_page,
      ...(status ? { status } : {}),
    },
  });
  return response.data;
}

export async function buscarPedido(id: string): Promise<Order> {
  const response = await api.get<ApiResponse<Order>>(`/api/painel/pedidos/${id}`);
  return response.data.data;
}

export async function atualizarStatusPedido(
  id: string,
  status: OrderStatus,
): Promise<Order> {
  const response = await api.put<ApiResponse<Order>>(
    `/api/painel/pedidos/${id}/status`,
    { status },
  );
  return response.data.data;
}
