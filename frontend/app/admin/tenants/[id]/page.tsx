'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { TenantAdmin, User, SubscriptionPlan, SubscriptionStatus } from '@/types';
import {
  buscarTenant,
  atualizarTenant,
  alternarStatusTenant,
  listarUsuariosTenant,
  revogarSessoesUsuario,
} from '@/services/tenants';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconArrowLeft() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function IconPencil() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function IconXMark() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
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

function IconUserGroup() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5 text-gray-600">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
    </svg>
  );
}

function IconShieldExclamation() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.75c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286zm0 13.036h.008v.008H12v-.008z" />
    </svg>
  );
}

// ─── Badges ───────────────────────────────────────────────────────────────────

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

const PLANO_BADGE: Record<SubscriptionPlan, string> = {
  basic: 'bg-gray-700 text-gray-300 border-gray-600',
  plus: 'bg-violet-900/60 text-violet-300 border-violet-700',
};

const PLANO_LABEL: Record<SubscriptionPlan, string> = {
  basic: 'Basic',
  plus: 'Plus',
};

function PlanoBadge({ plan }: { plan: SubscriptionPlan | undefined }) {
  if (!plan) return <span className="text-sm text-gray-600 italic">Sem assinatura</span>;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${PLANO_BADGE[plan]}`}>
      {PLANO_LABEL[plan]}
    </span>
  );
}

const SUBSCRIPTION_STATUS_BADGE: Record<SubscriptionStatus, string> = {
  active: 'bg-emerald-900/40 text-emerald-400 border-emerald-800',
  trial: 'bg-blue-900/40 text-blue-400 border-blue-800',
  inactive: 'bg-gray-800 text-gray-500 border-gray-700',
};

const SUBSCRIPTION_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  active: 'Ativo',
  trial: 'Trial',
  inactive: 'Inativo',
};

function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${SUBSCRIPTION_STATUS_BADGE[status]}`}>
      {SUBSCRIPTION_STATUS_LABEL[status]}
    </span>
  );
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  tenant_owner: 'Owner',
  tenant_member: 'Membro',
};

const ROLE_BADGE: Record<string, string> = {
  super_admin: 'bg-violet-900/60 text-violet-300 border-violet-700',
  tenant_owner: 'bg-amber-900/40 text-amber-400 border-amber-800',
  tenant_member: 'bg-gray-800 text-gray-400 border-gray-700',
};

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${ROLE_BADGE[role] ?? ROLE_BADGE.tenant_member}`}>
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonDetail() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-4 w-24 bg-gray-800 rounded" />
      </div>
      <div className="flex items-center gap-4">
        <div className="h-8 w-48 bg-gray-700 rounded" />
        <div className="h-6 w-16 bg-gray-800 rounded-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-2">
            <div className="h-3 w-20 bg-gray-800 rounded" />
            <div className="h-5 w-32 bg-gray-700 rounded" />
          </div>
        ))}
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="h-4 w-24 bg-gray-800 rounded mb-4" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 bg-gray-800 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Modal de confirmação ─────────────────────────────────────────────────────

interface ModalConfirmacaoProps {
  title: string;
  description: string;
  confirmLabel: string;
  confirmClass: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ModalConfirmacao({
  title,
  description,
  confirmLabel,
  confirmClass,
  loading,
  onConfirm,
  onCancel,
}: ModalConfirmacaoProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-amber-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-amber-400"><IconShieldExclamation /></span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-white">{title}</h3>
            <p className="mt-1.5 text-sm text-gray-400">{description}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${confirmClass}`}
          >
            {loading && <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />}
            {loading ? 'Aguarde...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Formulário de edição inline ──────────────────────────────────────────────

interface EditForm {
  name: string;
  whatsapp: string;
  instagram: string;
}

interface EditErrors {
  name?: string;
  whatsapp?: string;
}

interface EditarTenantFormProps {
  tenant: TenantAdmin;
  onSaved: (updated: TenantAdmin) => void;
  onCancel: () => void;
}

function EditarTenantForm({ tenant, onSaved, onCancel }: EditarTenantFormProps) {
  const [form, setForm] = useState<EditForm>({
    name: tenant.name,
    whatsapp: tenant.whatsapp,
    instagram: tenant.instagram ?? '',
  });
  const [errors, setErrors] = useState<EditErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const handleField = (field: keyof EditForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const errs: EditErrors = {};
    if (!form.name.trim()) errs.name = 'Nome é obrigatório.';
    if (!form.whatsapp.trim()) errs.whatsapp = 'WhatsApp é obrigatório.';
    else if (!/^\d{10,15}$/.test(form.whatsapp.replace(/\D/g, '')))
      errs.whatsapp = 'Informe um número válido com DDI (ex: 5511999999999).';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setGlobalError(null);
    try {
      const updated = await atualizarTenant(tenant.id, {
        name: form.name.trim(),
        whatsapp: form.whatsapp.replace(/\D/g, ''),
        instagram: form.instagram.trim(),
      });
      onSaved(updated);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> }; status?: number } };
      if (axiosErr.response?.status === 422 && axiosErr.response.data?.errors) {
        const apiErrors = axiosErr.response.data.errors;
        setErrors({
          name: apiErrors.name?.[0],
          whatsapp: apiErrors.whatsapp?.[0],
        });
      } else {
        setGlobalError(axiosErr.response?.data?.message ?? 'Erro ao salvar. Tente novamente.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          ref={firstRef}
          type="text"
          value={form.name}
          onChange={(e) => handleField('name', e.target.value)}
          className={`w-full bg-gray-800 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-violet-500 transition-colors ${
            errors.name ? 'border-red-700' : 'border-gray-700'
          }`}
        />
        {errors.name && <p className="mt-1.5 text-xs text-red-400">{errors.name}</p>}
      </div>

      {/* Slug — somente leitura */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1.5">Slug</label>
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-gray-500 font-mono cursor-not-allowed">
            {tenant.slug}
          </div>
          <span className="text-xs text-gray-600 whitespace-nowrap">Imutável</span>
        </div>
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
        <label className="block text-sm font-medium text-gray-300 mb-1.5">Instagram</label>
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
      </div>

      {/* Ações */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2.5 text-sm font-medium text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl transition-colors flex items-center gap-2"
        >
          {saving ? (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <IconCheck />
          )}
          {saving ? 'Salvando...' : 'Salvar alterações'}
        </button>
      </div>
    </form>
  );
}

// ─── Card de informação ───────────────────────────────────────────────────────

function InfoItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">{label}</p>
      <div className="text-sm text-gray-200">{children}</div>
    </div>
  );
}

// ─── Linha de usuário ─────────────────────────────────────────────────────────

interface UserRowProps {
  user: User;
  onRevoke: (user: User) => void;
  revoking: boolean;
}

function UserRow({ user, onRevoke, revoking }: UserRowProps) {
  return (
    <tr className="hover:bg-gray-800/50 transition-colors border-b border-gray-800 last:border-0">
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center flex-shrink-0 border border-gray-700">
            <span className="text-gray-400 text-xs font-semibold">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-200">{user.name}</p>
            <p className="text-xs text-gray-500">{user.email}</p>
          </div>
        </div>
      </td>
      <td className="px-5 py-3.5">
        <RoleBadge role={user.role} />
      </td>
      <td className="px-5 py-3.5">
        {user.email_verified_at ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Verificado
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
            Pendente
          </span>
        )}
      </td>
      <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
        {formatDate(user.created_at)}
      </td>
      <td className="px-5 py-3.5">
        <button
          onClick={() => onRevoke(user)}
          disabled={revoking}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-400 bg-red-900/20 border border-red-800 hover:bg-red-900/40 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {revoking ? (
            <span className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <IconShieldExclamation />
          )}
          {revoking ? 'Revogando...' : 'Revogar sessões'}
        </button>
      </td>
    </tr>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function TenantDetalhePage() {
  const { id } = useParams<{ id: string }>();

  const [tenant, setTenant] = useState<TenantAdmin | null>(null);
  const [usuarios, setUsuarios] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingUsuarios, setLoadingUsuarios] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editando, setEditando] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState(false);

  const [revogandoUsuario, setRevogandoUsuario] = useState<string | null>(null);
  const [confirmRevogar, setConfirmRevogar] = useState<User | null>(null);

  const [sucessoMensagem, setSucessoMensagem] = useState<string | null>(null);

  const mostrarSucesso = (msg: string) => {
    setSucessoMensagem(msg);
    setTimeout(() => setSucessoMensagem(null), 4000);
  };

  const carregarTenant = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await buscarTenant(id);
      setTenant(data);
    } catch {
      setError('Não foi possível carregar o tenant. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const carregarUsuarios = useCallback(async () => {
    setLoadingUsuarios(true);
    try {
      const res = await listarUsuariosTenant(id);
      setUsuarios(Array.isArray(res.data) ? res.data : []);
    } catch {
      // sem bloquear a página em caso de erro nos usuários
    } finally {
      setLoadingUsuarios(false);
    }
  }, [id]);

  useEffect(() => {
    carregarTenant();
    carregarUsuarios();
  }, [carregarTenant, carregarUsuarios]);

  const handleToggleStatus = async () => {
    if (!tenant) return;
    setTogglingStatus(true);
    setError(null);
    try {
      const updated = await alternarStatusTenant(tenant.id);
      setTenant(updated);
      mostrarSucesso(updated.active ? 'Tenant ativado com sucesso.' : 'Tenant suspenso com sucesso.');
    } catch {
      setError('Não foi possível alterar o status. Tente novamente.');
    } finally {
      setTogglingStatus(false);
      setConfirmToggle(false);
    }
  };

  const handleSavedEdit = (updated: TenantAdmin) => {
    setTenant(updated);
    setEditando(false);
    mostrarSucesso('Informações do tenant atualizadas.');
  };

  const handleRevogarSessoes = async () => {
    if (!confirmRevogar) return;
    setRevogandoUsuario(confirmRevogar.id);
    try {
      await revogarSessoesUsuario(confirmRevogar.id);
      mostrarSucesso(`Sessões de ${confirmRevogar.name} revogadas com sucesso.`);
    } catch {
      setError('Não foi possível revogar as sessões. Tente novamente.');
    } finally {
      setRevogandoUsuario(null);
      setConfirmRevogar(null);
    }
  };

  if (loading) return <SkeletonDetail />;

  if (error && !tenant) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/tenants"
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <IconArrowLeft />
          Voltar para tenants
        </Link>
        <div className="flex items-start gap-2.5 bg-red-900/30 border border-red-800 text-red-400 rounded-xl px-4 py-3 text-sm max-w-lg">
          <IconExclamationTriangle />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!tenant) return null;

  return (
    <>
      {/* Modal confirmação toggle status */}
      {confirmToggle && (
        <ModalConfirmacao
          title={tenant.active ? 'Suspender tenant?' : 'Ativar tenant?'}
          description={
            tenant.active
              ? `A loja "${tenant.name}" ficará inacessível para clientes e usuários. Você pode reativar a qualquer momento.`
              : `A loja "${tenant.name}" voltará a funcionar normalmente.`
          }
          confirmLabel={tenant.active ? 'Suspender' : 'Ativar'}
          confirmClass={
            tenant.active
              ? 'bg-red-700 hover:bg-red-600 text-white'
              : 'bg-emerald-700 hover:bg-emerald-600 text-white'
          }
          loading={togglingStatus}
          onConfirm={handleToggleStatus}
          onCancel={() => setConfirmToggle(false)}
        />
      )}

      {/* Modal confirmação revogar sessões */}
      {confirmRevogar && (
        <ModalConfirmacao
          title="Revogar todas as sessões?"
          description={`O usuário "${confirmRevogar.name}" será desconectado de todos os dispositivos imediatamente.`}
          confirmLabel="Revogar sessões"
          confirmClass="bg-red-700 hover:bg-red-600 text-white"
          loading={revogandoUsuario === confirmRevogar.id}
          onConfirm={handleRevogarSessoes}
          onCancel={() => setConfirmRevogar(null)}
        />
      )}

      <div className="space-y-6">
        {/* Navegação */}
        <Link
          href="/admin/tenants"
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <IconArrowLeft />
          Voltar para tenants
        </Link>

        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-white">{tenant.name}</h1>
            <StatusBadge active={tenant.active} />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!editando && (
              <button
                onClick={() => setEditando(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-gray-300 bg-gray-800 border border-gray-700 hover:bg-gray-700 hover:text-white rounded-xl transition-colors"
              >
                <IconPencil />
                Editar
              </button>
            )}
            <button
              onClick={() => setConfirmToggle(true)}
              disabled={togglingStatus}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-xl border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                tenant.active
                  ? 'text-red-400 bg-red-900/20 border-red-800 hover:bg-red-900/40'
                  : 'text-emerald-400 bg-emerald-900/20 border-emerald-800 hover:bg-emerald-900/40'
              }`}
            >
              {tenant.active ? 'Suspender' : 'Ativar'}
            </button>
          </div>
        </div>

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

        {/* Formulário de edição */}
        {editando ? (
          <div className="bg-gray-900 border border-violet-800/50 rounded-xl p-6">
            <h2 className="text-sm font-semibold text-white mb-5">Editar informações</h2>
            <EditarTenantForm
              tenant={tenant}
              onSaved={handleSavedEdit}
              onCancel={() => setEditando(false)}
            />
          </div>
        ) : (
          <>
            {/* Cards de informação */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Slug */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
                <InfoItem label="Slug">
                  <span className="font-mono text-violet-400">/{tenant.slug}</span>
                </InfoItem>
              </div>

              {/* WhatsApp */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
                <InfoItem label="WhatsApp">
                  {tenant.whatsapp ? (
                    <a
                      href={`https://wa.me/${tenant.whatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                      +{tenant.whatsapp}
                    </a>
                  ) : (
                    <span className="text-gray-600 italic">Não informado</span>
                  )}
                </InfoItem>
              </div>

              {/* Instagram */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
                <InfoItem label="Instagram">
                  {tenant.instagram ? (
                    <a
                      href={`https://instagram.com/${tenant.instagram.replace('@', '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-pink-400 hover:text-pink-300 transition-colors"
                    >
                      @{tenant.instagram.replace('@', '')}
                    </a>
                  ) : (
                    <span className="text-gray-600 italic">Não informado</span>
                  )}
                </InfoItem>
              </div>

              {/* Criado em */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
                <InfoItem label="Criado em">
                  {formatDateTime(tenant.created_at)}
                </InfoItem>
              </div>

              {/* Plano */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 space-y-3">
                <InfoItem label="Plano">
                  <PlanoBadge plan={tenant.active_subscription?.plan} />
                </InfoItem>
                {tenant.active_subscription && (
                  <InfoItem label="Status da assinatura">
                    <SubscriptionStatusBadge status={tenant.active_subscription.status} />
                  </InfoItem>
                )}
              </div>

              {/* Owner */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
                <InfoItem label="Owner">
                  {tenant.owner ? (
                    <div>
                      <p className="text-gray-200 font-medium">{tenant.owner.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{tenant.owner.email}</p>
                    </div>
                  ) : (
                    <span className="text-gray-600 italic">Sem owner cadastrado</span>
                  )}
                </InfoItem>
              </div>
            </div>

            {/* Vencimento da assinatura */}
            {tenant.active_subscription?.expires_at && (
              <div className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4">
                <InfoItem label="Vencimento da assinatura">
                  {formatDateTime(tenant.active_subscription.expires_at)}
                </InfoItem>
              </div>
            )}
          </>
        )}

        {/* Seção de usuários */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-800 flex items-center gap-2">
            <IconUserGroup />
            <h2 className="text-sm font-semibold text-white">
              Usuários do tenant
              {!loadingUsuarios && (
                <span className="ml-2 text-xs font-normal text-gray-500">({usuarios.length})</span>
              )}
            </h2>
          </div>

          {loadingUsuarios ? (
            <div className="p-6 space-y-3 animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 bg-gray-800 rounded-lg" />
              ))}
            </div>
          ) : usuarios.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center px-6">
              <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center mb-3">
                <IconUserGroup />
              </div>
              <p className="text-sm font-medium text-gray-400">Nenhum usuário neste tenant</p>
              <p className="text-xs text-gray-600 mt-1">
                Usuários aparecem aqui após aceitar um convite.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/50">
                    <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Usuário</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Desde</th>
                    <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((user) => (
                    <UserRow
                      key={user.id}
                      user={user}
                      onRevoke={(u) => setConfirmRevogar(u)}
                      revoking={revogandoUsuario === user.id}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
