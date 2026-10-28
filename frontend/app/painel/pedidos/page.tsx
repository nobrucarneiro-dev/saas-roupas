'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { Order, OrderStatus, PaginationMeta } from '@/types';
import { listarPedidos, atualizarStatusPedido } from '@/services/pedidos';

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
}

const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  new: {
    label: 'Novo',
    badge: 'bg-orange-50 text-orange-700',
    dot: 'bg-orange-500',
  },
  pending_payment: {
    label: 'Aguardando pagamento',
    badge: 'bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
  },
  paid: {
    label: 'Pago',
    badge: 'bg-green-50 text-green-700',
    dot: 'bg-green-500',
  },
  shipped: {
    label: 'Enviado',
    badge: 'bg-blue-50 text-blue-700',
    dot: 'bg-blue-500',
  },
  delivered: {
    label: 'Entregue',
    badge: 'bg-gray-100 text-gray-600',
    dot: 'bg-gray-400',
  },
  cancelled: {
    label: 'Cancelado',
    badge: 'bg-red-50 text-red-700',
    dot: 'bg-red-500',
  },
};

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: 'new', label: 'Novo' },
  { value: 'pending_payment', label: 'Aguardando pagamento' },
  { value: 'paid', label: 'Pago' },
  { value: 'shipped', label: 'Enviado' },
  { value: 'delivered', label: 'Entregue' },
];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  new: 'paid',
  pending_payment: 'paid',
  paid: 'shipped',
  shipped: 'delivered',
};

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconShoppingBag() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  );
}

function IconChevronLeft() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-3.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

function IconEye() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-6 py-4"><div className="h-4 w-28 bg-gray-200 rounded" /></td>
      <td className="px-6 py-4">
        <div className="space-y-1.5">
          <div className="h-4 w-36 bg-gray-200 rounded" />
          <div className="h-3 w-24 bg-gray-100 rounded" />
        </div>
      </td>
      <td className="px-6 py-4"><div className="h-4 w-20 bg-gray-200 rounded" /></td>
      <td className="px-6 py-4"><div className="h-5 w-16 bg-gray-200 rounded-full" /></td>
      <td className="px-6 py-4"><div className="flex gap-2"><div className="h-8 w-20 bg-gray-200 rounded-lg" /><div className="h-8 w-28 bg-gray-200 rounded-lg" /></div></td>
    </tr>
  );
}

// ─── Badge de status ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderStatus }) {
  const config = STATUS_CONFIG[status];
  if (!config) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
        Desconhecido
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

// ─── Paginação ────────────────────────────────────────────────────────────────

interface PaginacaoProps {
  meta: PaginationMeta;
  onPage: (page: number) => void;
}

function Paginacao({ meta, onPage }: PaginacaoProps) {
  const { current_page, last_page, from, to, total } = meta;

  if (last_page <= 1) return null;

  const pages: (number | '...')[] = [];

  if (last_page <= 7) {
    for (let i = 1; i <= last_page; i++) pages.push(i);
  } else {
    pages.push(1);
    if (current_page > 3) pages.push('...');
    for (let i = Math.max(2, current_page - 1); i <= Math.min(last_page - 1, current_page + 1); i++) {
      pages.push(i);
    }
    if (current_page < last_page - 2) pages.push('...');
    pages.push(last_page);
  }

  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
      <p className="text-sm text-gray-500">
        Mostrando{' '}
        <span className="font-medium text-gray-700">{from ?? 0}</span>–
        <span className="font-medium text-gray-700">{to ?? 0}</span>{' '}
        de <span className="font-medium text-gray-700">{total}</span> pedido{total !== 1 ? 's' : ''}
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPage(current_page - 1)}
          disabled={current_page === 1}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Página anterior"
        >
          <IconChevronLeft />
        </button>

        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`ellipsis-${i}`} className="px-2 text-gray-400 text-sm select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p as number)}
              className={`min-w-[36px] h-9 px-2 rounded-lg text-sm font-medium transition-colors ${
                p === current_page
                  ? 'bg-orange-500 text-white'
                  : 'text-gray-600 hover:bg-orange-50 hover:text-orange-600'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button
          onClick={() => onPage(current_page + 1)}
          disabled={current_page === last_page}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Próxima página"
        >
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}

// ─── Select de status inline ──────────────────────────────────────────────────

interface StatusSelectProps {
  pedido: Order;
  onUpdate: (pedido: Order, newStatus: OrderStatus) => void;
  loading: boolean;
}

function StatusSelect({ pedido, onUpdate, loading }: StatusSelectProps) {
  const nextStatus = NEXT_STATUS[pedido.status];

  if (!nextStatus) {
    return (
      <span className="text-xs text-gray-400 italic">Finalizado</span>
    );
  }

  const nextConfig = STATUS_CONFIG[nextStatus];

  return (
    <button
      onClick={() => onUpdate(pedido, nextStatus)}
      disabled={loading}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 hover:opacity-80 ${nextConfig.badge}`}
    >
      {loading ? (
        <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <IconChevronDown />
      )}
      {loading ? 'Salvando...' : `→ ${nextConfig.label}`}
    </button>
  );
}

// ─── Estado vazio ─────────────────────────────────────────────────────────────

function EstadoVazio({ filtroAtivo }: { filtroAtivo: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-6">
      <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mb-4">
        <IconShoppingBag />
      </div>
      <h3 className="text-base font-semibold text-gray-900">
        {filtroAtivo ? 'Nenhum pedido com esse status' : 'Nenhum pedido ainda'}
      </h3>
      <p className="mt-1 text-sm text-gray-500 max-w-xs">
        {filtroAtivo
          ? 'Tente selecionar outro filtro ou ver todos os pedidos.'
          : 'Os pedidos feitos pelos clientes na sua loja aparecerão aqui.'}
      </p>
    </div>
  );
}

// ─── Linha da tabela ──────────────────────────────────────────────────────────

interface PedidoRowProps {
  pedido: Order;
  onUpdateStatus: (pedido: Order, newStatus: OrderStatus) => void;
  actionLoading: string | null;
}

function PedidoRow({ pedido, onUpdateStatus, actionLoading }: PedidoRowProps) {
  const isLoading = actionLoading === pedido.id;

  return (
    <tr className="hover:bg-orange-50 transition-colors">
      <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap font-mono">
        #{pedido.id.slice(0, 8).toUpperCase()}
      </td>
      <td className="px-6 py-4">
        <p className="text-sm font-medium text-gray-900">{pedido.customer_name}</p>
        <p className="text-xs text-gray-400 mt-0.5">{pedido.customer_phone}</p>
      </td>
      <td className="px-6 py-4 text-sm font-semibold text-gray-900 whitespace-nowrap">
        {formatCurrency(pedido.total)}
      </td>
      <td className="px-6 py-4">
        <StatusBadge status={pedido.status} />
      </td>
      <td className="px-6 py-4 text-sm text-gray-400 whitespace-nowrap">
        {formatDate(pedido.created_at)}
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/painel/pedidos/${pedido.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 hover:text-orange-600 rounded-lg transition-colors"
          >
            <IconEye />
            Ver
          </Link>
          <StatusSelect
            pedido={pedido}
            onUpdate={onUpdateStatus}
            loading={isLoading}
          />
        </div>
      </td>
    </tr>
  );
}

// ─── Abas de filtro ───────────────────────────────────────────────────────────

interface FiltroAbasProps {
  filtro: OrderStatus | '';
  onChange: (status: OrderStatus | '') => void;
}

function FiltroAbas({ filtro, onChange }: FiltroAbasProps) {
  const tabs: Array<{ value: OrderStatus | ''; label: string }> = [
    { value: '', label: 'Todos' },
    ...STATUS_OPTIONS,
  ];

  return (
    <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl w-full sm:w-auto overflow-x-auto">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
            filtro === tab.value
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function PedidosPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const statusParam = searchParams.get('status') as OrderStatus | null;
  const pageParam = Number(searchParams.get('page') ?? '1');

  const [pedidos, setPedidos] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const filtro: OrderStatus | '' = (statusParam as OrderStatus) ?? '';
  const page = pageParam < 1 ? 1 : pageParam;

  const updateUrl = useCallback(
    (newFiltro: OrderStatus | '', newPage: number) => {
      const params = new URLSearchParams();
      if (newFiltro) params.set('status', newFiltro);
      if (newPage > 1) params.set('page', String(newPage));
      const qs = params.toString();
      router.push(`/painel/pedidos${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router],
  );

  const carregar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listarPedidos({ page, per_page: 15, status: filtro });
      setPedidos(res.data);
      setMeta(res.meta);
    } catch {
      setError('Não foi possível carregar os pedidos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [page, filtro]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleFiltro = (novoFiltro: OrderStatus | '') => {
    updateUrl(novoFiltro, 1);
  };

  const handlePage = (novaPage: number) => {
    updateUrl(filtro, novaPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateStatus = async (pedido: Order, newStatus: OrderStatus) => {
    setActionLoading(pedido.id);
    try {
      const atualizado = await atualizarStatusPedido(pedido.id, newStatus);
      setPedidos((prev) => prev.map((p) => (p.id === atualizado.id ? atualizado : p)));
    } catch {
      setError('Não foi possível atualizar o status. Tente novamente.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
          <p className="mt-1 text-sm text-gray-500">
            {meta
              ? `${meta.total} pedido${meta.total !== 1 ? 's' : ''}${filtro ? ` com status "${STATUS_CONFIG[filtro].label}"` : ''}`
              : 'Gerencie os pedidos da sua loja'}
          </p>
        </div>
        <FiltroAbas filtro={filtro} onChange={handleFiltro} />
      </div>

      {/* Erro global */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nº</th>
                <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Data</th>
                <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
              ) : pedidos.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EstadoVazio filtroAtivo={!!filtro} />
                  </td>
                </tr>
              ) : (
                pedidos.map((pedido) => (
                  <PedidoRow
                    key={pedido.id}
                    pedido={pedido}
                    onUpdateStatus={handleUpdateStatus}
                    actionLoading={actionLoading}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && meta && <Paginacao meta={meta} onPage={handlePage} />}
      </div>
    </div>
  );
}
