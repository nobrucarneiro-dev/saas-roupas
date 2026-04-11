import api from './api';

export interface ClientePedido {
  id: string;
  tenant: {
    name: string;
    slug: string;
    whatsapp: string;
  };
  customer_name: string;
  customer_phone: string;
  status: 'new' | 'paid' | 'shipped' | 'delivered';
  total: number;
  items: Array<{
    id: string;
    product_name: string;
    price: number;
    quantity: number;
  }>;
  payments: Array<{
    id: string;
    status: string;
    amount: number;
    payment_method: string | null;
    approved_at: string | null;
    created_at: string;
  }>;
  created_at: string;
}

export interface ListaPedidosResponse {
  data: ClientePedido[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  message: string;
  status: number;
}

export interface DetalhePedidoResponse {
  data: ClientePedido;
  message: string;
  status: number;
}

export const clientePedidosService = {
  /**
   * Listar pedidos do cliente pelo telefone
   */
  async listar(phone: string, name?: string, page = 1): Promise<ListaPedidosResponse> {
    const params = new URLSearchParams({ phone, page: page.toString() });
    if (name) params.append('name', name);
    
    const response = await api.get(`/api/cliente/pedidos?${params.toString()}`);
    return response.data;
  },

  /**
   * Ver detalhes de um pedido específico
   */
  async detalhe(id: string, phone: string): Promise<DetalhePedidoResponse> {
    const response = await api.get(`/api/cliente/pedidos/${id}?phone=${phone}`);
    return response.data;
  },
};
