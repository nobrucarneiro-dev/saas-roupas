'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { clientePedidosService, ClientePedido } from '@/services/clientePedidos';
import Link from 'next/link';
import { isAxiosError } from 'axios';

export default function ClientePedidoDetalhePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const phone = searchParams.get('phone') || '';

  const [pedido, setPedido] = useState<ClientePedido | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!phone || !id) {
      setError('Telefone e ID do pedido são obrigatórios');
      setLoading(false);
      return;
    }

    carregarPedido();
  }, [id, phone]);

  const carregarPedido = async () => {
    try {
      const response = await clientePedidosService.detalhe(id, phone);
      setPedido(response.data);
    } catch (err: unknown) {
      const message = isAxiosError<{ message?: string }>(err) ? err.response?.data?.message : undefined;
      setError(message || 'Erro ao carregar pedido');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR');
  };

  const statusLabels: Record<string, { label: string; color: string; icon: string }> = {
    new: { label: 'Novo', color: 'bg-blue-100 text-blue-800', icon: '📦' },
    paid: { label: 'Pago', color: 'bg-green-100 text-green-800', icon: '✅' },
    shipped: { label: 'Enviado', color: 'bg-purple-100 text-purple-800', icon: '🚚' },
    delivered: { label: 'Entregue', color: 'bg-gray-100 text-gray-800', icon: '🎉' },
  };

  const paymentStatusLabels: Record<string, { label: string; color: string }> = {
    pending: { label: 'Pendente', color: 'text-yellow-600' },
    approved: { label: 'Aprovado', color: 'text-green-600' },
    rejected: { label: 'Rejeitado', color: 'text-red-600' },
    cancelled: { label: 'Cancelado', color: 'text-gray-600' },
    refunded: { label: 'Reembolsado', color: 'text-purple-600' },
    in_process: { label: 'Em Processamento', color: 'text-blue-600' },
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando pedido...</p>
        </div>
      </div>
    );
  }

  if (error || !pedido) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-red-600 mb-4">{error || 'Pedido não encontrado'}</p>
            <Link
              href="/cliente/pedidos"
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              ← Voltar para meus pedidos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = statusLabels[pedido.status] || statusLabels.new;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Link
          href={`/cliente/pedidos?phone=${phone}`}
          className="text-indigo-600 hover:text-indigo-700 font-medium mb-6 inline-block"
        >
          ← Voltar para meus pedidos
        </Link>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">
                Pedido #{pedido.id.slice(0, 8)}
              </h1>
              <p className="text-sm text-gray-500">
                {formatDateTime(pedido.created_at)}
              </p>
            </div>
            <div className="text-right">
              <span
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${statusInfo.color}`}
              >
                <span>{statusInfo.icon}</span>
                {statusInfo.label}
              </span>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6">
            <h3 className="font-semibold text-gray-900 mb-2">Loja</h3>
            <p className="text-gray-700">{pedido.tenant.name}</p>
            <a
              href={`https://wa.me/${pedido.tenant.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-green-600 hover:text-green-700 text-sm mt-1 inline-flex items-center gap-1"
            >
              <span>💬</span> Falar com a loja
            </a>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="font-bold text-gray-900 mb-4">Itens do Pedido</h2>
          <div className="space-y-3">
            {pedido.items.map((item) => (
              <div key={item.id} className="flex justify-between items-center py-3 border-b border-gray-100 last:border-0">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.product_name}</p>
                  <p className="text-sm text-gray-500">
                    Quantidade: {item.quantity} × {formatCurrency(item.price)}
                  </p>
                </div>
                <p className="font-semibold text-gray-900">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t border-gray-200 flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-900">Total</span>
            <span className="text-2xl font-bold text-indigo-600">
              {formatCurrency(pedido.total)}
            </span>
          </div>
        </div>

        {pedido.payments.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="font-bold text-gray-900 mb-4">Histórico de Pagamentos</h2>
            <div className="space-y-3">
              {pedido.payments.map((payment) => {
                const paymentStatus = paymentStatusLabels[payment.status] || paymentStatusLabels.pending;
                return (
                  <div key={payment.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                    <div className="flex-1">
                      <p className={`font-medium ${paymentStatus.color}`}>
                        {paymentStatus.label}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatDateTime(payment.created_at)}
                      </p>
                      {payment.payment_method && (
                        <p className="text-xs text-gray-400 mt-1">
                          Método: {payment.payment_method}
                        </p>
                      )}
                    </div>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(payment.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            <strong>Dúvidas sobre seu pedido?</strong> Entre em contato diretamente com a loja pelo WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
