'use client';

import { useEffect, useState } from 'react';
import type { MetricasAdmin } from '@/types';
import { getMetricasAdmin } from '@/services/analytics';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value);
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconBuildingOffice() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
    </svg>
  );
}

function IconBuildingOfficeActive() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconUsers() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );
}

function IconShoppingBag() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  );
}

function IconCurrencyDollar() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconExclamationTriangle() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  );
}

function IconArrowPath() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  );
}

// ─── Card de métrica ──────────────────────────────────────────────────────────

interface MetricCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  description?: string;
}

function MetricCard({ label, value, icon, iconBg, iconColor, description }: MetricCardProps) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl px-6 py-5 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        <span className={iconColor}>{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-white mt-1 leading-none">{value}</p>
        {description && (
          <p className="text-xs text-gray-600 mt-1.5">{description}</p>
        )}
      </div>
    </div>
  );
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl px-6 py-5 flex items-start gap-4 animate-pulse">
      <div className="w-12 h-12 bg-gray-800 rounded-xl flex-shrink-0" />
      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <div className="h-3 w-24 bg-gray-800 rounded" />
        <div className="h-7 w-20 bg-gray-700 rounded" />
        <div className="h-3 w-32 bg-gray-800 rounded" />
      </div>
    </div>
  );
}

// ─── Destaque de saúde da plataforma ─────────────────────────────────────────

interface SaudeProps {
  metricas: MetricasAdmin;
}

function SaudePlataforma({ metricas }: SaudeProps) {
  const taxaAtividade =
    metricas.total_tenants > 0
      ? Math.round((metricas.tenants_ativos / metricas.total_tenants) * 100)
      : 0;

  const cor =
    taxaAtividade >= 80
      ? { bar: 'bg-emerald-500', text: 'text-emerald-400', label: 'Excelente' }
      : taxaAtividade >= 50
      ? { bar: 'bg-yellow-500', text: 'text-yellow-400', label: 'Moderado' }
      : { bar: 'bg-red-500', text: 'text-red-400', label: 'Baixo' };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl px-6 py-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-200">Saúde da plataforma</h2>
        <span className={`text-xs font-medium ${cor.text}`}>{cor.label}</span>
      </div>

      <div className="space-y-4">
        {/* Taxa de atividade */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-gray-500">Tenants ativos</p>
            <p className="text-xs font-medium text-gray-300">{taxaAtividade}%</p>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${cor.bar}`}
              style={{ width: `${taxaAtividade}%` }}
            />
          </div>
          <p className="text-xs text-gray-600 mt-1">
            {metricas.tenants_ativos} de {metricas.total_tenants} tenants ativos
          </p>
        </div>

        {/* Usuários por tenant */}
        <div className="pt-2 border-t border-gray-800">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Usuários por tenant</p>
            <p className="text-sm font-semibold text-gray-200">
              {metricas.total_tenants > 0
                ? (metricas.total_usuarios / metricas.total_tenants).toFixed(1)
                : '—'}
            </p>
          </div>
          <p className="text-xs text-gray-600 mt-0.5">média de usuários por loja</p>
        </div>

        {/* Pedidos por tenant */}
        <div className="pt-2 border-t border-gray-800">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Pedidos por tenant</p>
            <p className="text-sm font-semibold text-gray-200">
              {metricas.total_tenants > 0
                ? (metricas.total_pedidos / metricas.total_tenants).toFixed(1)
                : '—'}
            </p>
          </div>
          <p className="text-xs text-gray-600 mt-0.5">média de pedidos por loja</p>
        </div>
      </div>
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function MetricasAdminPage() {
  const [metricas, setMetricas] = useState<MetricasAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recarregando, setRecarregando] = useState(false);

  const carregar = async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    else setRecarregando(true);
    setError(null);
    try {
      const data = await getMetricasAdmin();
      setMetricas(data);
    } catch {
      setError('Não foi possível carregar as métricas. Tente novamente.');
    } finally {
      setLoading(false);
      setRecarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Métricas</h1>
          <p className="mt-1 text-sm text-gray-400">
            Visão geral da plataforma em tempo real
          </p>
        </div>
        <button
          onClick={() => carregar(true)}
          disabled={loading || recarregando}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-300 bg-gray-800 border border-gray-700 hover:bg-gray-700 hover:text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed self-start sm:self-auto"
        >
          <span className={recarregando ? 'animate-spin' : ''}>
            <IconArrowPath />
          </span>
          Atualizar
        </button>
      </div>

      {/* Erro */}
      {error && (
        <div className="flex items-start gap-2.5 bg-red-900/30 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm">
          <IconExclamationTriangle />
          <div className="flex-1">
            <span>{error}</span>
            <button
              onClick={() => carregar()}
              className="ml-2 underline hover:no-underline"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      )}

      {/* Cards de métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
        ) : metricas ? (
          <>
            <MetricCard
              label="Total de Tenants"
              value={formatNumber(metricas.total_tenants)}
              icon={<IconBuildingOffice />}
              iconBg="bg-violet-900/40"
              iconColor="text-violet-400"
              description="Lojas cadastradas na plataforma"
            />
            <MetricCard
              label="Tenants Ativos"
              value={formatNumber(metricas.tenants_ativos)}
              icon={<IconBuildingOfficeActive />}
              iconBg="bg-emerald-900/40"
              iconColor="text-emerald-400"
              description={
                metricas.total_tenants > 0
                  ? `${Math.round((metricas.tenants_ativos / metricas.total_tenants) * 100)}% do total`
                  : 'Nenhum tenant cadastrado'
              }
            />
            <MetricCard
              label="Total de Usuários"
              value={formatNumber(metricas.total_usuarios)}
              icon={<IconUsers />}
              iconBg="bg-blue-900/40"
              iconColor="text-blue-400"
              description="Owners e membros de equipe"
            />
            <MetricCard
              label="Total de Pedidos"
              value={formatNumber(metricas.total_pedidos)}
              icon={<IconShoppingBag />}
              iconBg="bg-orange-900/40"
              iconColor="text-orange-400"
              description="Pedidos registrados em todas as lojas"
            />
            <MetricCard
              label="Receita da Plataforma"
              value={formatCurrency(metricas.receita_plataforma)}
              icon={<IconCurrencyDollar />}
              iconBg="bg-yellow-900/40"
              iconColor="text-yellow-400"
              description="Total movimentado em pedidos"
            />
          </>
        ) : null}
      </div>

      {/* Painel de saúde */}
      {!loading && metricas && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SaudePlataforma metricas={metricas} />

          {/* Resumo rápido */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl px-6 py-5">
            <h2 className="text-sm font-semibold text-gray-200 mb-4">Resumo rápido</h2>
            <dl className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-gray-800">
                <dt className="text-sm text-gray-500">Tenants suspensos</dt>
                <dd className="text-sm font-semibold text-red-400">
                  {formatNumber(metricas.total_tenants - metricas.tenants_ativos)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-800">
                <dt className="text-sm text-gray-500">Ticket médio por pedido</dt>
                <dd className="text-sm font-semibold text-gray-200">
                  {metricas.total_pedidos > 0
                    ? formatCurrency(metricas.receita_plataforma / metricas.total_pedidos)
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-800">
                <dt className="text-sm text-gray-500">Receita média por tenant</dt>
                <dd className="text-sm font-semibold text-gray-200">
                  {metricas.total_tenants > 0
                    ? formatCurrency(metricas.receita_plataforma / metricas.total_tenants)
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-sm text-gray-500">Pedidos por usuário</dt>
                <dd className="text-sm font-semibold text-gray-200">
                  {metricas.total_usuarios > 0
                    ? (metricas.total_pedidos / metricas.total_usuarios).toFixed(1)
                    : '—'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
