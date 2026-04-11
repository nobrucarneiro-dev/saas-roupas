'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Subscription, SubscriptionPlan, SubscriptionStatus } from '@/types';
import { getAssinatura } from '@/services/assinatura';

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(date));
}

function getRemainingDays(expiresAt: string): number {
  const now = new Date();
  const expiry = new Date(expiresAt);

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfExpiry = new Date(
    expiry.getFullYear(),
    expiry.getMonth(),
    expiry.getDate(),
  ).getTime();

  const diffMs = startOfExpiry - startOfToday;
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="h-6 w-40 bg-gray-200 rounded mb-6" />
      <div className="space-y-4">
        <div>
          <div className="h-3 w-16 bg-gray-100 rounded mb-2" />
          <div className="h-8 w-28 bg-gray-200 rounded" />
        </div>
        <div>
          <div className="h-3 w-16 bg-gray-100 rounded mb-2" />
          <div className="h-6 w-24 bg-gray-200 rounded" />
        </div>
        <div>
          <div className="h-3 w-28 bg-gray-100 rounded mb-2" />
          <div className="h-6 w-32 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}

function PlanBadge({ plan }: { plan: SubscriptionPlan }) {
  if (plan === 'plus') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200 uppercase tracking-wide">
        <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
        plus
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wide">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
      basic
    </span>
  );
}

function StatusBadge({ status }: { status: SubscriptionStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        active
      </span>
    );
  }

  if (status === 'trial') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        trial
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      inactive
    </span>
  );
}

function StatusAlert({ assinatura }: { assinatura: Subscription }) {
  if (assinatura.status === 'trial') {
    const diasRestantes = getRemainingDays(assinatura.expires_at);
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Seu período de teste termina em {diasRestantes} {diasRestantes === 1 ? 'dia' : 'dias'}.
      </div>
    );
  }

  if (assinatura.status === 'inactive') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        Sua assinatura está suspensa. Regularize o pagamento para reativar os recursos da loja.
      </div>
    );
  }

  return null;
}

export default function AssinaturaPage() {
  const [assinatura, setAssinatura] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getAssinatura();
        setAssinatura(data);
      } catch {
        setError('Não foi possível carregar os dados da assinatura.');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const expiresAtLabel = useMemo(() => {
    if (!assinatura) return '';
    return formatDate(assinatura.expires_at);
  }, [assinatura]);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Assinatura</h1>
        <p className="mt-1 text-sm text-gray-500">
          Acompanhe o plano atual e o status da assinatura da sua loja.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonCard />
      ) : assinatura ? (
        <>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Plano atual
                </p>
                <PlanBadge plan={assinatura.plan} />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Status
                </p>
                <StatusBadge status={assinatura.status} />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Expira em
                </p>
                <p className="text-sm font-semibold text-gray-900">{expiresAtLabel}</p>
              </div>
            </div>
          </div>

          <StatusAlert assinatura={assinatura} />
        </>
      ) : null}
    </div>
  );
}
