'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { MetricasPainel, User } from '@/types';
import { getMe } from '@/services/auth';
import { getMetricasPainel } from '@/services/analytics';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value);
}

const funnelLabels = {
  store_view: 'Visitas à loja',
  product_view: 'Produtos vistos',
  add_to_cart: 'Adições ao carrinho',
  checkout_start: 'Checkouts iniciados',
  payment_created: 'Pagamentos iniciados',
  payment_approved: 'Pagamentos aprovados',
  whatsapp_click: 'Cliques no WhatsApp',
} as const;

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconCube({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
    </svg>
  );
}

function IconCheckCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconShoppingBag({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  );
}

function IconBell({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  );
}

function IconCurrencyDollar({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconEye({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconChatBubble({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
    </svg>
  );
}

function IconLockClosed({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-4 w-24 bg-gray-200 rounded" />
        <div className="w-10 h-10 bg-gray-200 rounded-lg" />
      </div>
      <div className="h-8 w-32 bg-gray-200 rounded mb-1" />
      <div className="h-3 w-20 bg-gray-100 rounded" />
    </div>
  );
}

// ─── Card de métrica ──────────────────────────────────────────────────────────

interface MetricCardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  highlight?: boolean;
  borderLeft?: boolean;
  valueBold?: boolean;
  valueColor?: string;
}

function MetricCard({ label, value, sub, icon, iconBg, iconColor, highlight, borderLeft, valueBold, valueColor }: MetricCardProps) {
  return (
    <div className={`
      bg-white rounded-2xl border shadow-sm p-6 transition-shadow duration-200 hover:shadow-md
      ${highlight ? 'bg-orange-50 border-orange-200' : 'border-gray-100'}
      ${borderLeft ? 'border-l-4 border-l-orange-500' : ''}
    `}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${iconBg}`}>
          <span className={iconColor}>{icon}</span>
        </div>
      </div>
      <p className={`text-3xl font-bold leading-none ${valueColor || 'text-gray-900'}`}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

// ─── Acesso restrito ─────────────────────────────────────────────────────────

function AcessoRestrito() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start gap-4">
      <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
        <IconLockClosed className="size-5 text-amber-600" />
      </div>
      <div>
        <p className="font-semibold text-amber-900">Métricas disponíveis para proprietários</p>
        <p className="mt-1 text-sm text-amber-700">
          O dashboard de analytics está disponível apenas para o proprietário da loja. Entre em contato com o responsável para obter acesso.
        </p>
      </div>
    </div>
  );
}

// ─── Seção de atalhos rápidos ─────────────────────────────────────────────────

function IconArrowRight({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className || "size-5"}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  );
}

function QuickActions() {
  const actions = [
    { 
      href: '/painel/produtos/novo', 
      icon: <IconCube className="size-6" />,
      iconBg: 'bg-orange-100',
      iconColor: 'text-orange-600',
      label: 'Adicionar produto', 
      description: 'Cadastre um novo item no catálogo',
    },
    { 
      href: '/painel/pedidos', 
      icon: <IconShoppingBag className="size-6" />,
      iconBg: 'bg-purple-100',
      iconColor: 'text-purple-600',
      label: 'Ver pedidos', 
      description: 'Acompanhe os pedidos recentes',
    },
    { 
      href: '/painel/loja', 
      icon: <IconCube className="size-6" />,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      label: 'Editar loja', 
      description: 'Atualize os dados da sua loja',
    },
  ];

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Ações rápidas</h2>
      {actions.map((action) => (
        <a
          key={action.href}
          href={action.href}
          className="flex items-center gap-4 bg-white border border-gray-200 hover:border-orange-200 hover:bg-orange-50 rounded-xl p-4 transition-all duration-150 hover:shadow-sm group"
        >
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${action.iconBg}`}>
            <span className={action.iconColor}>{action.icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900">{action.label}</p>
            <p className="text-xs text-gray-500 truncate">{action.description}</p>
          </div>
          <IconArrowRight className="text-gray-400 group-hover:text-orange-500 transition-colors flex-shrink-0" />
        </a>
      ))}
    </div>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [metricas, setMetricas] = useState<MetricasPainel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const userData = await getMe();
        setUser(userData);

        if (userData.role !== 'tenant_member') {
          const data = await getMetricasPainel();
          setMetricas(data);
        }
      } catch {
        setError('Não foi possível carregar as métricas. Tente novamente.');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const isMember = user?.role === 'tenant_member';

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {loading ? 'Dashboard' : `Olá, ${user?.name.split(' ')[0]} 👋`}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Aqui está um resumo do desempenho da sua loja.
          </p>
        </div>
        {!loading && user && (
          <a
            href={`/${user.tenant?.slug || 'loja'}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-orange-600 bg-white border border-orange-300 hover:bg-orange-50 rounded-lg transition-colors"
          >
            Ver minha loja
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
          </a>
        )}
      </div>

      {/* Erro global */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Métricas — skeleton ou cards */}
      {!isMember && (
        <>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {Array.from({ length: 7 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : metricas ? (
            <div className="space-y-6">
              {/* Seção: Seus produtos */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Seus produtos</h2>
                  <Link href="/painel/produtos" className="text-sm font-medium text-orange-600 hover:text-orange-700 flex items-center gap-1">
                    Ver todos
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <MetricCard
                    label="Total de produtos"
                    value={formatNumber(metricas.total_produtos)}
                    sub="no catálogo"
                    icon={<IconCube className="size-5" />}
                    iconBg="bg-blue-100"
                    iconColor="text-blue-600"
                  />
                  <MetricCard
                    label="Produtos ativos"
                    value={formatNumber(metricas.produtos_ativos)}
                    sub={`${metricas.total_produtos > 0 ? Math.round((metricas.produtos_ativos / metricas.total_produtos) * 100) : 0}% do total`}
                    icon={<IconCheckCircle className="size-5" />}
                    iconBg="bg-green-100"
                    iconColor="text-green-600"
                  />
                </div>
              </div>

              {/* Seção: Pedidos recentes */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Pedidos recentes</h2>
                  <Link href="/painel/pedidos" className="text-sm font-medium text-orange-600 hover:text-orange-700 flex items-center gap-1">
                    Ver todos
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <MetricCard
                    label="Total de pedidos"
                    value={formatNumber(metricas.total_pedidos)}
                    sub="todos os tempos"
                    icon={<IconShoppingBag className="size-5" />}
                    iconBg="bg-purple-100"
                    iconColor="text-purple-600"
                  />
                  <MetricCard
                    label="Pedidos novos"
                    value={formatNumber(metricas.pedidos_novos)}
                    sub="aguardando atenção"
                    icon={<IconBell className="size-5" />}
                    iconBg="bg-orange-100"
                    iconColor="text-orange-600"
                    highlight={metricas.pedidos_novos > 0}
                    borderLeft={metricas.pedidos_novos > 0}
                  />
                  <MetricCard
                    label="Receita total"
                    value={formatCurrency(metricas.receita_total)}
                    sub="todos os pedidos"
                    icon={<IconCurrencyDollar className="size-5" />}
                    iconBg="bg-emerald-100"
                    iconColor="text-emerald-600"
                    valueColor="text-emerald-700"
                  />
                </div>
              </div>

              {/* Seção: Analytics da loja */}
              <div>
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Este mês</h2>
                  <p className="text-sm text-gray-500">Analytics da loja</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <MetricCard
                    label="Visualizações"
                    value={formatNumber(metricas.visualizacoes_mes)}
                    sub="visitas ao catálogo"
                    icon={<IconEye className="size-5" />}
                    iconBg="bg-cyan-100"
                    iconColor="text-cyan-600"
                  />
                  <MetricCard
                    label="Cliques no WhatsApp"
                    value={formatNumber(metricas.cliques_whatsapp_mes)}
                    sub="intenções de compra"
                    icon={<IconChatBubble className="size-5" />}
                    iconBg="bg-green-100"
                    iconColor="text-green-600"
                  />
                </div>
              </div>

              {/* Seção: funil validável do piloto */}
              <div>
                <div className="mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Funil dos últimos 30 dias</h2>
                  <p className="text-sm text-gray-500">Eventos usados para validar o piloto e suas origens</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-3">
                  {Object.entries(funnelLabels).map(([event, label]) => (
                    <div key={event} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                      <p className="text-xs text-gray-500 min-h-8">{label}</p>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {formatNumber(metricas.funil_30_dias?.[event as keyof typeof funnelLabels] ?? 0)}
                      </p>
                    </div>
                  ))}
                </div>
                {metricas.funil_por_origem_30_dias?.length > 0 && (
                  <div className="mt-4 overflow-x-auto bg-white rounded-xl border border-gray-100 shadow-sm">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-gray-500">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium">Origem</th>
                          <th className="px-4 py-3 text-left font-medium">Evento</th>
                          <th className="px-4 py-3 text-right font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {metricas.funil_por_origem_30_dias.map((item) => (
                          <tr key={`${item.source}-${item.event}`}>
                            <td className="px-4 py-3 font-medium text-gray-800">{item.source}</td>
                            <td className="px-4 py-3 text-gray-600">{funnelLabels[item.event]}</td>
                            <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatNumber(item.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                    <p className="text-sm font-semibold text-gray-900">Da visita ao carrinho</p>
                    <p className="mt-2 text-3xl font-bold text-orange-600">{metricas.taxas_conversao_30_dias.visita_para_carrinho}%</p>
                    <p className="mt-1 text-xs text-gray-500">De cada 100 visitas, quantas adicionaram um produto.</p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                    <p className="text-sm font-semibold text-gray-900">Do checkout ao pagamento</p>
                    <p className="mt-2 text-3xl font-bold text-emerald-600">{metricas.taxas_conversao_30_dias.checkout_para_pagamento}%</p>
                    <p className="mt-1 text-xs text-gray-500">De cada 100 checkouts, quantos viraram pagamento aprovado.</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {[['Mais vistos', metricas.mais_vistos_30_dias], ['Mais vendidos', metricas.mais_vendidos_30_dias]].map(([title, rows]) => (
                    <div key={title as string} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                      <h3 className="text-sm font-semibold text-gray-900">{title as string}</h3>
                      <div className="mt-3 space-y-2">{(rows as MetricasPainel['mais_vistos_30_dias']).length === 0 ? <p className="text-xs text-gray-400">Ainda sem dados suficientes.</p> : (rows as MetricasPainel['mais_vistos_30_dias']).map((row, index) => <div key={row.product_id} className="flex items-center justify-between text-sm"><span className="truncate text-gray-600">{index + 1}. {row.product_name}</span><span className="font-bold text-gray-900">{row.total}</span></div>)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}

      {/* Acesso restrito para tenant_member */}
      {!loading && isMember && <AcessoRestrito />}

      {/* Ações rápidas + Dica — todos os roles */}
      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <QuickActions />
          </div>

          {/* Dica da plataforma */}
          <div className="lg:col-span-2 bg-gradient-to-br from-[#1E1B4B] to-[#6366F1] rounded-2xl p-8 text-white flex flex-col justify-between shadow-lg">
            <div>
              <p className="text-sm font-semibold text-[#FACC15] uppercase tracking-wide mb-3">Dica da plataforma</p>
              <h3 className="text-2xl font-bold leading-snug mb-3">
                Compartilhe o link da sua loja no Instagram
              </h3>
              <p className="text-base text-white/90 leading-relaxed">
                Coloque o link da loja na bio do seu perfil e nas stories para converter seguidores em clientes.
              </p>
            </div>
            <Link
              href="/painel/loja"
              className="mt-6 inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 transition-colors text-sm font-semibold text-white px-5 py-3 rounded-lg w-fit shadow-md"
            >
              Ver dados da loja
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
