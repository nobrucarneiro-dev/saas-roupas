'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { TenantAdmin, AdminTenantMeta, SubscriptionPlan, TenantForm } from '@/types';
import {
  listarTenants,
  criarTenant,
  alternarStatusTenant,
  convidarTenant,
} from '@/services/tenants';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// ─── Configuração de plano ────────────────────────────────────────────────────

interface PlanoConfig {
  label: string;
  badge: string;
}

const PLANO_CONFIG: Record<SubscriptionPlan, PlanoConfig> = {
  basic: {
    label: 'Basic',
    badge: 'bg-gray-700 text-gray-300 border-gray-600',
  },
  plus: {
    label: 'Plus',
    badge: 'bg-violet-900/60 text-violet-300 border-violet-700',
  },
};

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconPlus() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function IconBuildingOffice() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 text-gray-600">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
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

function IconEye() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconXMark() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function IconExclamationTriangle() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse border-b border-gray-800">
      <td className="px-6 py-4">
        <div className="space-y-1.5">
          <div className="h-4 w-36 bg-gray-700 rounded" />
          <div className="h-3 w-24 bg-gray-800 rounded" />
        </div>
      </td>
      <td className="px-6 py-4"><div className="h-5 w-16 bg-gray-700 rounded-full" /></td>
      <td className="px-6 py-4"><div className="h-4 w-28 bg-gray-700 rounded" /></td>
      <td className="px-6 py-4"><div className="h-5 w-14 bg-gray-700 rounded-full" /></td>
      <td className="px-6 py-4"><div className="h-4 w-20 bg-gray-700 rounded" /></td>
      <td className="px-6 py-4">
        <div className="flex gap-2">
          <div className="h-8 w-16 bg-gray-700 rounded-lg" />
          <div className="h-8 w-24 bg-gray-700 rounded-lg" />
        </div>
      </td>
    </tr>
  );
}

// ─── Badge status ─────────────────────────────────────────────────────────────

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-900/40 text-emerald-400 border border-emerald-800">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
      Ativo
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-900/40 text-red-400 border border-red-800">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      Suspenso
    </span>
  );
}

// ─── Badge plano ──────────────────────────────────────────────────────────────

function PlanoBadge({ plan }: { plan: SubscriptionPlan | undefined }) {
  if (!plan) {
    return (
      <span className="text-xs text-gray-600 italic">—</span>
    );
  }
  const config = PLANO_CONFIG[plan];
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${config.badge}`}>
      {config.label}
    </span>
  );
}

// ─── Paginação ────────────────────────────────────────────────────────────────

interface PaginacaoProps {
  meta: AdminTenantMeta;
  onPage: (page: number) => void;
}

function Paginacao({ meta, onPage }: PaginacaoProps) {
  const { current_page, last_page, total } = meta;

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
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-800">
      <p className="text-sm text-gray-500">
        Total de{' '}
        <span className="font-medium text-gray-300">{total}</span>{' '}
        tenant{total !== 1 ? 's' : ''}
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPage(current_page - 1)}
          disabled={current_page === 1}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Página anterior"
        >
          <IconChevronLeft />
        </button>

        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`ellipsis-${i}`} className="px-2 text-gray-600 text-sm select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p as number)}
              className={`min-w-[36px] h-9 px-2 rounded-lg text-sm font-medium transition-colors ${
                p === current_page
                  ? 'bg-violet-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button
          onClick={() => onPage(current_page + 1)}
          disabled={current_page === last_page}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Próxima página"
        >
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}

// ─── Estado vazio ─────────────────────────────────────────────────────────────

function EstadoVazio() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-6">
      <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mb-4">
        <IconBuildingOffice />
      </div>
      <h3 className="text-base font-semibold text-gray-200">Nenhum tenant cadastrado</h3>
      <p className="mt-1 text-sm text-gray-500 max-w-xs">
        Crie o primeiro tenant da plataforma clicando em &quot;Novo Tenant&quot;.
      </p>
    </div>
  );
}

// ─── Linha da tabela ──────────────────────────────────────────────────────────

interface TenantRowProps {
  tenant: TenantAdmin;
  onToggleStatus: (tenant: TenantAdmin) => void;
  actionLoading: string | null;
}

function TenantRow({ tenant, onToggleStatus, actionLoading }: TenantRowProps) {
  const isLoading = actionLoading === tenant.id;

  return (
    <tr className="hover:bg-gray-800/50 transition-colors border-b border-gray-800 last:border-0">
      <td className="px-6 py-4">
        <p className="text-sm font-semibold text-gray-100">{tenant.name}</p>
        <p className="text-xs text-gray-500 font-mono mt-0.5">/{tenant.slug}</p>
      </td>
      <td className="px-6 py-4">
        <PlanoBadge plan={tenant.active_subscription?.plan} />
      </td>
      <td className="px-6 py-4">
        {tenant.owner ? (
          <div>
            <p className="text-sm text-gray-300">{tenant.owner.name}</p>
            <p className="text-xs text-gray-600 mt-0.5">{tenant.owner.email}</p>
          </div>
        ) : (
          <span className="text-xs text-gray-600 italic">Sem owner</span>
        )}
      </td>
      <td className="px-6 py-4">
        <StatusBadge active={tenant.active} />
      </td>
      <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
        {formatDate(tenant.created_at)}
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/tenants/${tenant.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-300 bg-gray-800 border border-gray-700 hover:bg-gray-700 hover:text-white rounded-lg transition-colors"
          >
            <IconEye />
            Ver
          </Link>
          <button
            onClick={() => onToggleStatus(tenant)}
            disabled={isLoading}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              tenant.active
                ? 'text-red-400 bg-red-900/20 border-red-800 hover:bg-red-900/40'
                : 'text-emerald-400 bg-emerald-900/20 border-emerald-800 hover:bg-emerald-900/40'
            }`}
          >
            {isLoading ? (
              <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : null}
            {isLoading
              ? 'Aguarde...'
              : tenant.active
              ? 'Suspender'
              : 'Ativar'}
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Modal Novo Tenant ────────────────────────────────────────────────────────

interface ModalNovoTenantProps {
  onClose: () => void;
  onSaved: (tenant: TenantAdmin) => void;
}

function ModalNovoTenant({ onClose, onSaved }: ModalNovoTenantProps) {
  const [form, setForm] = useState<TenantForm>({
    name: '',
    slug: '',
    whatsapp: '',
    instagram: '',
    owner_email: '',
  });
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof TenantForm, string>>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  const handleNameChange = (name: string) => {
    setForm((prev) => ({
      ...prev,
      name,
      slug: slugManuallyEdited ? prev.slug : slugify(name),
    }));
    setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleSlugChange = (slug: string) => {
    setSlugManuallyEdited(true);
    setForm((prev) => ({ ...prev, slug: slugify(slug) }));
    setErrors((prev) => ({ ...prev, slug: undefined }));
  };

  const handleField = (field: keyof TenantForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof TenantForm, string>> = {};
    if (!form.name.trim()) newErrors.name = 'Nome é obrigatório.';
    if (!form.slug.trim()) newErrors.slug = 'Slug é obrigatório.';
    else if (!/^[a-z0-9-]+$/.test(form.slug)) newErrors.slug = 'Slug só pode ter letras minúsculas, números e hífens.';
    if (!form.whatsapp.trim()) newErrors.whatsapp = 'WhatsApp é obrigatório.';
    else if (!/^\d{10,15}$/.test(form.whatsapp.replace(/\D/g, ''))) newErrors.whatsapp = 'Informe um número válido com DDI (ex: 5511999999999).';
    if (!form.owner_email.trim()) newErrors.owner_email = 'E-mail do proprietário é obrigatório.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.owner_email)) newErrors.owner_email = 'Informe um e-mail válido.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setGlobalError(null);

    try {
      const tenant = await criarTenant({
        ...form,
        whatsapp: form.whatsapp.replace(/\D/g, ''),
      });
      onSaved(tenant);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> }; status?: number } };
      if (axiosErr.response?.status === 422 && axiosErr.response.data?.errors) {
        const apiErrors = axiosErr.response.data.errors;
        setErrors({
          name: apiErrors.name?.[0],
          slug: apiErrors.slug?.[0],
          whatsapp: apiErrors.whatsapp?.[0],
          instagram: apiErrors.instagram?.[0],
          owner_email: apiErrors.owner_email?.[0],
        });
      } else {
        setGlobalError(axiosErr.response?.data?.message ?? 'Erro ao criar tenant. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 className="text-base font-semibold text-white">Novo Tenant</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Fechar"
          >
            <IconXMark />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="px-6 py-5 space-y-4">
            {globalError && (
              <div className="flex items-start gap-2.5 bg-red-900/30 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm">
                <IconExclamationTriangle />
                <span>{globalError}</span>
              </div>
            )}

            {/* Nome */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Nome da loja <span className="text-red-500">*</span>
              </label>
              <input
                ref={firstInputRef}
                type="text"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ex: Moda Feminina Central"
                className={`w-full bg-gray-800 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-colors ${
                  errors.name ? 'border-red-700' : 'border-gray-700'
                }`}
              />
              {errors.name && <p className="mt-1.5 text-xs text-red-400">{errors.name}</p>}
            </div>

            {/* Slug */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Slug <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center rounded-xl overflow-hidden border border-gray-700 focus-within:ring-2 focus-within:ring-violet-500">
                <span className="px-3 py-2.5 bg-gray-700 text-gray-400 text-sm font-mono select-none whitespace-nowrap">
                  seu-dominio.com/
                </span>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="moda-feminina"
                  className="flex-1 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none font-mono"
                />
              </div>
              {errors.slug ? (
                <p className="mt-1.5 text-xs text-red-400">{errors.slug}</p>
              ) : (
                <p className="mt-1.5 text-xs text-gray-600">
                  Imutável após criação. Usado na URL pública da loja.
                </p>
              )}
            </div>

            {/* WhatsApp */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                WhatsApp <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.whatsapp}
                onChange={(e) => handleField('whatsapp', e.target.value)}
                placeholder="5511999999999"
                className={`w-full bg-gray-800 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-colors ${
                  errors.whatsapp ? 'border-red-700' : 'border-gray-700'
                }`}
              />
              {errors.whatsapp ? (
                <p className="mt-1.5 text-xs text-red-400">{errors.whatsapp}</p>
              ) : (
                <p className="mt-1.5 text-xs text-gray-600">Com DDI. Ex: 5511999999999</p>
              )}
            </div>

            {/* Instagram */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Instagram
              </label>
              <div className="flex items-center rounded-xl overflow-hidden border border-gray-700 focus-within:ring-2 focus-within:ring-violet-500">
                <span className="px-3 py-2.5 bg-gray-700 text-gray-400 text-sm select-none">@</span>
                <input
                  type="text"
                  value={form.instagram}
                  onChange={(e) => handleField('instagram', e.target.value)}
                  placeholder="minhalojaoficial"
                  className="flex-1 bg-gray-800 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none"
                />
              </div>
              {errors.instagram && <p className="mt-1.5 text-xs text-red-400">{errors.instagram}</p>}
            </div>

            {/* Divisor */}
            <div className="border-t border-gray-800 pt-1" />

            {/* E-mail do proprietário */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                E-mail do proprietário <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={form.owner_email}
                onChange={(e) => handleField('owner_email', e.target.value)}
                placeholder="dono@minhaloja.com"
                className={`w-full bg-gray-800 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-colors ${
                  errors.owner_email ? 'border-red-700' : 'border-gray-700'
                }`}
              />
              {errors.owner_email ? (
                <p className="mt-1.5 text-xs text-red-400">{errors.owner_email}</p>
              ) : (
                <p className="mt-1.5 text-xs text-gray-600">
                  Um convite será enviado para este e-mail com acesso de proprietário.
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-semibold bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-colors flex items-center gap-2"
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {loading ? 'Criando...' : 'Criar Tenant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Modal Convite Tenant ─────────────────────────────────────────────────────

interface ModalConviteTenantProps {
  onClose: () => void;
  onSent: (email: string) => void;
}

function ModalConviteTenant({ onClose, onSent }: ModalConviteTenantProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const emailTrim = email.trim();
    if (!emailTrim) {
      setError('E-mail é obrigatório.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError('Informe um e-mail válido.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await convidarTenant(emailTrim);
      onSent(emailTrim);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message ?? 'Erro ao enviar convite. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 className="text-base font-semibold text-white">Convidar Tenant</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Fechar"
          >
            <IconXMark />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="px-6 py-5 space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 bg-red-900/30 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm">
                <IconExclamationTriangle />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                E-mail <span className="text-red-500">*</span>
              </label>
              <input
                ref={inputRef}
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="admin@novaloja.com"
                className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-semibold bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-colors flex items-center gap-2"
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              {loading ? 'Enviando...' : 'Enviar convite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function TenantsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const pageParam = Number(searchParams.get('page') ?? '1');
  const page = pageParam < 1 ? 1 : pageParam;

  const [tenants, setTenants] = useState<TenantAdmin[]>([]);
  const [meta, setMeta] = useState<AdminTenantMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showConviteModal, setShowConviteModal] = useState(false);
  const [sucessoMensagem, setSucessoMensagem] = useState<string | null>(null);

  const updateUrl = useCallback(
    (newPage: number) => {
      const params = new URLSearchParams();
      if (newPage > 1) params.set('page', String(newPage));
      const qs = params.toString();
      router.push(`/admin/tenants${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router],
  );

  const carregar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listarTenants({ page, per_page: 20 });
      setTenants(res.data);
      setMeta(res.meta);
    } catch {
      setError('Não foi possível carregar os tenants. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    if (!sucessoMensagem) return;
    const timer = setTimeout(() => setSucessoMensagem(null), 3000);
    return () => clearTimeout(timer);
  }, [sucessoMensagem]);

  const handlePage = (novaPage: number) => {
    updateUrl(novaPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleStatus = async (tenant: TenantAdmin) => {
    setActionLoading(tenant.id);
    setError(null);
    try {
      const atualizado = await alternarStatusTenant(tenant.id);
      setTenants((prev) => prev.map((t) => (t.id === atualizado.id ? atualizado : t)));
    } catch {
      setError('Não foi possível atualizar o status do tenant. Tente novamente.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleTenantCriado = (novo: TenantAdmin) => {
    setShowModal(false);
    setTenants((prev) => [novo, ...prev]);
    setMeta((prev) =>
      prev ? { ...prev, total: prev.total + 1 } : { current_page: 1, last_page: 1, per_page: 20, total: 1 },
    );
  };

  const handleConviteEnviado = (email: string) => {
    setShowConviteModal(false);
    setSucessoMensagem(`Convite enviado para ${email}`);
  };

  const totalAtivos = tenants.filter((t) => t.active).length;

  return (
    <>
      {showModal && (
        <ModalNovoTenant
          onClose={() => setShowModal(false)}
          onSaved={handleTenantCriado}
        />
      )}

      {showConviteModal && (
        <ModalConviteTenant
          onClose={() => setShowConviteModal(false)}
          onSent={handleConviteEnviado}
        />
      )}

      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Tenants</h1>
            <p className="mt-1 text-sm text-gray-400">
              {meta
                ? `${meta.total} loja${meta.total !== 1 ? 's' : ''} cadastrada${meta.total !== 1 ? 's' : ''} na plataforma`
                : 'Gerencie todas as lojas da plataforma'}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setShowConviteModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-gray-200 bg-gray-800 border border-gray-700 hover:bg-gray-700 rounded-xl transition-colors"
            >
              <IconPlus />
              + Convidar Tenant
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-violet-600 hover:bg-violet-500 text-white rounded-xl transition-colors"
            >
              <IconPlus />
              Novo Tenant
            </button>
          </div>
        </div>

        {/* Cards de resumo */}
        {meta && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total</p>
              <p className="text-2xl font-bold text-white mt-1">{meta.total}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Ativos</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{totalAtivos}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 col-span-2 sm:col-span-1">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Suspensos</p>
              <p className="text-2xl font-bold text-red-400 mt-1">{tenants.length - totalAtivos}</p>
            </div>
          </div>
        )}

        {/* Toast de sucesso */}
        {sucessoMensagem && (
          <div className="flex items-center gap-2.5 bg-emerald-900/30 border border-emerald-800 text-emerald-400 rounded-xl px-4 py-3 text-sm">
            <IconCheck />
            <span>{sucessoMensagem}</span>
          </div>
        )}

        {/* Erro global */}
        {error && (
          <div className="flex items-start gap-2.5 bg-red-900/30 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm">
            <IconExclamationTriangle />
            <span>{error}</span>
          </div>
        )}

        {/* Tabela */}
        <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-800/50">
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Loja</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Plano</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Owner</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Criado em</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
                ) : tenants.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EstadoVazio />
                    </td>
                  </tr>
                ) : (
                  tenants.map((tenant) => (
                    <TenantRow
                      key={tenant.id}
                      tenant={tenant}
                      onToggleStatus={handleToggleStatus}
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
    </>
  );
}
