'use client';

import { useState } from 'react';
import { clientePedidosService, ClientePedido } from '@/services/clientePedidos';
import Link from 'next/link';
import { isAxiosError } from 'axios';

export default function ClientePedidosPage() {
  const [phone, setPhone] = useState('');
  const [pedidos, setPedidos] = useState<ClientePedido[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const handleBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!phone) {
      setError('Digite seu telefone');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await clientePedidosService.listar(phone);
      setPedidos(response.data);
      setSearched(true);
    } catch (err: unknown) {
      const message = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined;
      setError(message || 'Erro ao buscar pedidos');
      setPedidos([]);
    } finally {
      setLoading(false);
    }
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    return digits;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const statusLabels: Record<string, { label: string; color: string }> = {
    new: { label: 'Novo', color: 'bg-blue-100 text-blue-800' },
    paid: { label: 'Pago', color: 'bg-green-100 text-green-800' },
    shipped: { label: 'Enviado', color: 'bg-purple-100 text-purple-800' },
    delivered: { label: 'Entregue', color: 'bg-gray-100 text-gray-800' },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Meus Pedidos
          </h1>
          <p className="text-gray-600">
            Digite seu telefone para ver seus pedidos
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <form onSubmit={handleBuscar} className="space-y-4">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Telefone (com DDD)
              </label>
              <input
                type="tel"
                id="phone"
                placeholder="11999999999"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                maxLength={11}
              />
              <p className="text-xs text-gray-500 mt-1">
                Digite apenas números (ex: 11999999999)
              </p>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Buscando...' : 'Buscar Pedidos'}
            </button>
          </form>
        </div>

        {searched && pedidos.length === 0 && !loading && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-gray-600">
              Nenhum pedido encontrado para este telefone.
            </p>
          </div>
        )}

        {pedidos.length > 0 && (
          <div className="space-y-4">
            {pedidos.map((pedido) => (
              <Link
                key={pedido.id}
                href={`/cliente/pedidos/${pedido.id}?phone=${phone}`}
                className="block bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {pedido.tenant.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {new Date(pedido.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      statusLabels[pedido.status]?.color || 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {statusLabels[pedido.status]?.label || pedido.status}
                  </span>
                </div>

                <div className="space-y-1 mb-3">
                  {pedido.items.map((item) => (
                    <p key={item.id} className="text-sm text-gray-600">
                      {item.quantity}x {item.product_name}
                    </p>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-sm text-gray-600">Total</span>
                  <span className="text-lg font-bold text-gray-900">
                    {formatCurrency(pedido.total)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
