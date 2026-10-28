'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { Order, OrderStatus, OrderItem } from '@/types';
import { buscarPedido, atualizarStatusPedido } from '@/services/pedidos';
import { getAssinatura } from '@/services/assinatura';
import { useCheckout } from '@/hooks/useCheckout';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

// ─── Status config ────────────────────────────────────────────────────────────

interface StatusConfig {
  label: string;
  badge: string;
  dot: string;
  step: number;
}

const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  new: {
    label: 'Novo',
    badge: 'bg-orange-50 text-orange-700',
    dot: 'bg-orange-500',
    step: 0,
  },
  pending_payment: {
    label: 'Aguardando pagamento',
    badge: 'bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
    step: 0,
  },
  paid: {
    label: 'Pago',
    badge: 'bg-green-50 text-green-700',
    dot: 'bg-green-500',
    step: 1,
  },
  shipped: {
    label: 'Enviado',
    badge: 'bg-blue-50 text-blue-700',
    dot: 'bg-blue-500',
    step: 2,
  },
  delivered: {
    label: 'Entregue',
    badge: 'bg-gray-100 text-gray-600',
    dot: 'bg-gray-400',
    step: 3,
  },
  cancelled: {
    label: 'Cancelado',
    badge: 'bg-red-50 text-red-700',
    dot: 'bg-red-500',
    step: -1,
  },
};

const STATUS_SEQUENCE: OrderStatus[] = ['new', 'pending_payment', 'paid', 'shipped', 'delivered'];

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconArrowLeft() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 text-gray-400">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 text-gray-400">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
    </svg>
  );
}

function IconCalendar() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 text-gray-400">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
  );
}

function IconHash() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 text-gray-400">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 8.25h15m-16.5 7.5h15m-1.8-13.5l-3.9 19.5m-2.1-19.5l-3.9 19.5" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-3.5">
      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
    </svg>
  );
}

function IconWhatsApp() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-4">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonDetalhe() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-gray-200 rounded" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="h-5 w-32 bg-gray-200 rounded mb-4" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex justify-between py-3 border-b border-gray-100 last:border-0">
                <div className="space-y-1.5">
                  <div className="h-4 w-40 bg-gray-200 rounded" />
                  <div className="h-3 w-20 bg-gray-100 rounded" />
                </div>
                <div className="h-4 w-16 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="h-5 w-24 bg-gray-200 rounded mb-4" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3 py-2">
                <div className="h-5 w-5 bg-gray-200 rounded" />
                <div className="h-4 w-32 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Badge de status ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderStatus }) {
  const config = STATUS_CONFIG[status];
  if (!config) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 text-gray-600">
        <span className="w-2 h-2 rounded-full bg-gray-400" />
        Desconhecido
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${config.badge}`}>
      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

// ─── Progresso de status ──────────────────────────────────────────────────────

function ProgressoStatus({ status }: { status: OrderStatus }) {
  const currentStep = STATUS_CONFIG[status].step;

  return (
    <div className="flex items-center gap-0">
      {STATUS_SEQUENCE.map((s, i) => {
        const done = i <= currentStep;
        const active = i === currentStep;
        const config = STATUS_CONFIG[s];

        return (
          <div key={s} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-colors ${
                  done
                    ? active
                      ? `${config.dot} border-transparent text-white`
                      : 'bg-gray-400 border-transparent text-white'
                    : 'bg-white border-gray-200 text-gray-300'
                }`}
              >
                {done && !active ? <IconCheck /> : i + 1}
              </div>
              <span className={`text-xs whitespace-nowrap ${active ? 'font-semibold text-gray-900' : done ? 'text-gray-500' : 'text-gray-300'}`}>
                {config.label}
              </span>
            </div>
            {i < STATUS_SEQUENCE.length - 1 && (
              <div className={`h-0.5 flex-1 mx-2 mt-[-14px] rounded ${i < currentStep ? 'bg-gray-400' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Itens do pedido ──────────────────────────────────────────────────────────

function ItemRow({ item }: { item: OrderItem }) {
  const nome = item.product?.name ?? `Produto ${item.product_id.slice(0, 8)}`;
  const imagem = item.product?.images?.[0];

  return (
    <div className="flex items-center gap-4 py-4 border-b border-gray-100 last:border-0">
      <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded-lg overflow-hidden">
        {imagem ? (
          <img src={imagem} alt={nome} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs font-mono">
            IMG
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{nome}</p>
        <p className="text-xs text-gray-400 mt-0.5">
          {formatCurrency(item.price)} × {item.quantity}
        </p>
        {(item.size || item.color) && <p className="mt-1 text-xs font-medium text-[#5d8768]">{[item.size && `Tam. ${item.size}`, item.color && `Cor ${item.color}`].filter(Boolean).join(' • ')}</p>}
      </div>
      <div className="text-sm font-semibold text-gray-900 whitespace-nowrap">
        {formatCurrency(item.price * item.quantity)}
      </div>
    </div>
  );
}

// ─── Painel de ações de status ────────────────────────────────────────────────

interface PainelStatusProps {
  pedido: Order;
  saving: boolean;
  onUpdate: (status: OrderStatus) => void;
}

function PainelStatus({ pedido, saving, onUpdate }: PainelStatusProps) {
  const [selecionado, setSelecionado] = useState<OrderStatus>(pedido.status);

  const mudou = selecionado !== pedido.status;

  return (
    <div className="space-y-3">
      <select
        value={selecionado}
        onChange={(e) => setSelecionado(e.target.value as OrderStatus)}
        disabled={saving}
        className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {STATUS_SEQUENCE.map((s) => (
          <option key={s} value={s}>
            {STATUS_CONFIG[s].label}
          </option>
        ))}
      </select>

      {mudou && (
        <button
          onClick={() => onUpdate(selecionado)}
          disabled={saving}
          className="w-full px-4 py-2.5 text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors inline-flex items-center justify-center gap-2"
        >
          {saving ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Salvando...
            </>
          ) : (
            `Salvar — ${STATUS_CONFIG[selecionado].label}`
          )}
        </button>
      )}
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function DetalhePedidoPage() {
  const params = useParams();
  const id = params.id as string;

  const [pedido, setPedido] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPlusPlan, setIsPlusPlan] = useState(false);
  const { loading: checkoutLoading, error: checkoutError, clearError: clearCheckoutError, gerarLinkPagamento } = useCheckout();

  const carregar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await buscarPedido(id);
      setPedido(data);
    } catch {
      setError('Não foi possível carregar o pedido. Verifique a conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const carregarAssinatura = useCallback(async () => {
    try {
      const assinatura = await getAssinatura();
      setIsPlusPlan(assinatura.plan === 'plus');
    } catch {
      setIsPlusPlan(false);
    }
  }, []);

  useEffect(() => {
    carregar();
    carregarAssinatura();
  }, [carregar, carregarAssinatura]);

  const handleUpdateStatus = async (novoStatus: OrderStatus) => {
    if (!pedido) return;
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const atualizado = await atualizarStatusPedido(pedido.id, novoStatus);
      setPedido(atualizado);
      setSuccessMsg(`Status atualizado para "${STATUS_CONFIG[novoStatus].label}" com sucesso.`);
    } catch {
      setError('Não foi possível atualizar o status. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleGerarLinkPagamento = () => {
    if (!pedido) return;
    setSuccessMsg(null);
    gerarLinkPagamento(pedido.id);
  };

  const whatsappLink = pedido
    ? `https://wa.me/${pedido.customer_phone.replace(/\D/g, '')}?text=${encodeURIComponent([
        `Olá, ${pedido.customer_name}! Sobre seu pedido #${pedido.id.slice(0, 8).toUpperCase()}:`,
        ...(pedido.items ?? []).map((item) => `• ${item.quantity}x ${item.product?.name ?? item.product_id.slice(0, 8)}`),
        `Total: ${formatCurrency(pedido.total)}`,
        'Como posso ajudar?',
      ].join('\n'))}`
    : null;

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonDetalhe />
      </div>
    );
  }

  if (error && !pedido) {
    return (
      <div className="space-y-6">
        <Link
          href="/painel/pedidos"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-orange-600 transition-colors"
        >
          <IconArrowLeft />
          Voltar para pedidos
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 text-sm font-medium">{error}</p>
          <button
            onClick={carregar}
            className="mt-4 px-4 py-2 text-sm font-medium text-red-700 border border-red-300 rounded-lg hover:bg-red-100 transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (!pedido) return null;

  const itens = pedido.items ?? [];
  const subtotal = itens.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/painel/pedidos"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-orange-600 transition-colors"
          >
            <IconArrowLeft />
            Pedidos
          </Link>
          <span className="text-gray-300">/</span>
          <span className="text-sm font-mono text-gray-700">
            #{pedido.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
        <StatusBadge status={pedido.status} />
      </div>

      {/* Notificações */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
          {successMsg}
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-500 hover:text-emerald-700 ml-4 text-lg leading-none">×</button>
        </div>
      )}
      {error && pedido && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4 text-lg leading-none">×</button>
        </div>
      )}
      {checkoutError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-center justify-between">
          {checkoutError}
          <button onClick={clearCheckoutError} className="text-red-500 hover:text-red-700 ml-4 text-lg leading-none">×</button>
        </div>
      )}

      {/* Progresso */}
      <div className="bg-white rounded-xl border border-gray-200 px-6 py-5">
        <ProgressoStatus status={pedido.status} />
      </div>

      {/* Conteúdo principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Itens do pedido */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">
                Itens do pedido
                {itens.length > 0 && (
                  <span className="ml-2 text-gray-400 font-normal">({itens.length} {itens.length === 1 ? 'item' : 'itens'})</span>
                )}
              </h2>
            </div>
            <div className="px-6">
              {itens.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">Nenhum item registrado neste pedido.</p>
              ) : (
                itens.map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))
              )}
            </div>

            {/* Totais */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 space-y-2">
              {itens.length > 0 && subtotal !== pedido.total && (
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-gray-900">
                <span>Total</span>
                <span>{formatCurrency(pedido.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Painel lateral */}
        <div className="space-y-6">
          {/* Dados do cliente */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Cliente</h2>
            </div>
            <div className="px-6 py-4 space-y-3">
              <div className="flex items-center gap-3">
                <IconUser />
                <span className="text-sm text-gray-700">{pedido.customer_name}</span>
              </div>
              <div className="flex items-center gap-3">
                <IconPhone />
                <span className="text-sm text-gray-700">{pedido.customer_phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <IconCalendar />
                <span className="text-sm text-gray-700">{formatDate(pedido.created_at)}</span>
              </div>
              <div className="flex items-center gap-3">
                <IconHash />
                <span className="text-xs font-mono text-gray-400">{pedido.id}</span>
              </div>
              {pedido.source && <div className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-medium text-sky-700">Origem: {pedido.source}</div>}
            </div>
            {whatsappLink && (
              <div className="px-6 pb-4">
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-green-500 hover:bg-green-600 rounded-lg transition-colors"
                >
                  <IconWhatsApp />
                  Abrir conversa
                </a>
              </div>
            )}
          </div>

          {/* Atualizar status */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Atualizar status</h2>
            </div>
            <div className="px-6 py-4">
              <PainelStatus
                key={pedido.status}
                pedido={pedido}
                saving={saving}
                onUpdate={handleUpdateStatus}
              />

              {['new', 'pending_payment'].includes(pedido.status) && isPlusPlan && (
                <button
                  onClick={handleGerarLinkPagamento}
                  disabled={checkoutLoading}
                  className="mt-3 w-full px-4 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                >
                  {checkoutLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Gerando link...
                    </>
                  ) : (
                    '💳 Gerar link de pagamento'
                  )}
                </button>
              )}
            </div>
          </div>

          {pedido.status_history && pedido.status_history.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-100 px-6 py-4"><h2 className="text-sm font-semibold text-gray-900">Histórico</h2></div>
              <div className="space-y-3 px-6 py-4">
                {pedido.status_history.map((entry) => (
                  <div key={entry.id} className="text-xs text-gray-500">
                    <p><span className="font-semibold text-gray-700">{entry.responsible}</span> alterou para {STATUS_CONFIG[entry.to_status]?.label ?? entry.to_status}</p>
                    <p className="mt-0.5 text-gray-400">{formatDate(entry.created_at)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
