'use client';

import { useEffect, useState, useCallback } from 'react';
import type { User, Invitation, InvitationRole, ConvidarMembroForm } from '@/types';
import { listarEquipe, convidarMembro, removerMembro } from '@/services/equipe';
import { getMe } from '@/services/auth';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

// ─── Role config ──────────────────────────────────────────────────────────────

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  tenant_owner: 'Proprietário',
  tenant_member: 'Colaborador',
};

const ROLE_BADGE: Record<string, string> = {
  super_admin: 'bg-purple-50 text-purple-700 border-purple-200',
  tenant_owner: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  tenant_member: 'bg-gray-100 text-gray-600 border-gray-200',
};

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconUsers() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );
}

function IconUserPlus() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  );
}

function IconEnvelope() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4 text-amber-500">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function IconExclamation() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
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

// ─── Skeletons ────────────────────────────────────────────────────────────────

function SkeletonMembro() {
  return (
    <div className="flex items-center justify-between px-6 py-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gray-200 rounded-full flex-shrink-0" />
        <div className="space-y-1.5">
          <div className="h-4 w-32 bg-gray-200 rounded" />
          <div className="h-3 w-44 bg-gray-100 rounded" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="h-5 w-20 bg-gray-200 rounded-full" />
        <div className="h-8 w-8 bg-gray-100 rounded-lg" />
      </div>
    </div>
  );
}

// ─── Badge de role ────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${ROLE_BADGE[role] ?? ROLE_BADGE.tenant_member}`}>
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}

// ─── Modal de confirmação de remoção ─────────────────────────────────────────

interface ModalRemoverProps {
  membro: User;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

function ModalRemover({ membro, onConfirm, onCancel, loading }: ModalRemoverProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div className="relative bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <IconTrash />
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Fechar"
          >
            <IconXMark />
          </button>
        </div>

        <div>
          <h3 className="text-base font-semibold text-gray-900">Remover membro</h3>
          <p className="mt-1.5 text-sm text-gray-500">
            Tem certeza que deseja remover{' '}
            <span className="font-medium text-gray-700">{membro.name}</span> da equipe?
            O acesso deles será revogado imediatamente.
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <IconTrash />
            )}
            {loading ? 'Removendo...' : 'Remover'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Formulário de convite ────────────────────────────────────────────────────

interface FormConviteProps {
  onSuccess: (convite: Invitation) => void;
}

function FormConvite({ onSuccess }: FormConviteProps) {
  const [form, setForm] = useState<ConvidarMembroForm>({ email: '', role: 'tenant_member' });
  const [errors, setErrors] = useState<Partial<Record<keyof ConvidarMembroForm, string>>>({});
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(null), 5000);
    return () => clearTimeout(t);
  }, [successMsg]);

  function validate(): boolean {
    const next: Partial<Record<keyof ConvidarMembroForm, string>> = {};

    if (!form.email.trim()) {
      next.email = 'E-mail é obrigatório.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Informe um e-mail válido.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const convite = await convidarMembro(form);
      onSuccess(convite);
      setForm({ email: '', role: 'tenant_member' });
      setSuccessMsg(`Convite enviado para ${form.email}!`);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr?.response?.data?.message ?? 'Não foi possível enviar o convite. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  const roles: Array<{ value: InvitationRole; label: string; description: string }> = [
    {
      value: 'tenant_member',
      label: 'Colaborador',
      description: 'Pode gerenciar produtos e pedidos',
    },
    {
      value: 'tenant_owner',
      label: 'Proprietário',
      description: 'Acesso completo à loja',
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="text-base font-semibold text-gray-900">Convidar membro</h2>
        <p className="mt-0.5 text-sm text-gray-500">
          Envie um convite por e-mail para adicionar alguém à sua equipe.
        </p>
      </div>

      <div className="px-6 py-6">
        {successMsg && (
          <div className="flex items-center gap-2.5 mb-5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
            <IconCheck />
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2.5 mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            <IconExclamation />
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* E-mail */}
          <div className="space-y-1.5">
            <label htmlFor="email-convite" className="block text-sm font-medium text-gray-700">
              E-mail
            </label>
            <input
              id="email-convite"
              type="email"
              value={form.email}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, email: e.target.value }));
                setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              disabled={loading}
              placeholder="colaborador@exemplo.com"
              className={`w-full px-3 py-2.5 text-sm rounded-lg border transition-colors outline-none
                ${errors.email
                  ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300'
                  : 'border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'
                }
                disabled:bg-gray-50 disabled:cursor-not-allowed
              `}
            />
            {errors.email && (
              <p className="text-xs text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Perfil */}
          <div className="space-y-1.5">
            <p className="block text-sm font-medium text-gray-700">Perfil de acesso</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {roles.map((r) => (
                <label
                  key={r.value}
                  className={`relative flex cursor-pointer rounded-xl border p-4 transition-colors ${
                    form.role === r.value
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 bg-white hover:bg-gray-50'
                  } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r.value}
                    checked={form.role === r.value}
                    onChange={() => setForm((prev) => ({ ...prev, role: r.value }))}
                    disabled={loading}
                    className="sr-only"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className={`text-sm font-medium ${form.role === r.value ? 'text-indigo-700' : 'text-gray-900'}`}>
                      {r.label}
                    </span>
                    <span className="text-xs text-gray-500">{r.description}</span>
                  </div>
                  {form.role === r.value && (
                    <span className="absolute top-3 right-3 w-5 h-5 bg-indigo-600 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 12 12">
                        <path d="M3.707 5.293a1 1 0 00-1.414 1.414l1.414-1.414zM5 8l-.707.707a1 1 0 001.414 0L5 8zm4.707-3.293a1 1 0 00-1.414-1.414l1.414 1.414zm-7.414 2l2 2 1.414-1.414-2-2-1.414 1.414zm3.414 2l4-4-1.414-1.414-4 4 1.414 1.414z" />
                      </svg>
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <IconUserPlus />
              )}
              {loading ? 'Enviando...' : 'Enviar convite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Cartão de membro ─────────────────────────────────────────────────────────

interface MembroCardProps {
  membro: User;
  currentUserId: string;
  isOwner: boolean;
  onRemover: (membro: User) => void;
}

function MembroCard({ membro, currentUserId, isOwner, onRemover }: MembroCardProps) {
  const isCurrentUser = membro.id === currentUserId;
  const canRemove = isOwner && !isCurrentUser && membro.role !== 'tenant_owner';

  return (
    <div className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-indigo-700 font-semibold text-sm">
            {membro.name.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-gray-900 truncate">{membro.name}</p>
            {isCurrentUser && (
              <span className="text-xs text-gray-400 font-normal">(você)</span>
            )}
          </div>
          <p className="text-xs text-gray-400 truncate">{membro.email}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0 ml-4">
        <RoleBadge role={membro.role} />
        {canRemove && (
          <button
            onClick={() => onRemover(membro)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            aria-label={`Remover ${membro.name}`}
            title={`Remover ${membro.name}`}
          >
            <IconTrash />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Cartão de convite pendente ───────────────────────────────────────────────

interface ConviteCardProps {
  convite: Invitation;
}

function ConviteCard({ convite }: ConviteCardProps) {
  const expirado = new Date(convite.expires_at) < new Date();

  return (
    <div className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
          <IconEnvelope />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-gray-900 truncate">{convite.email}</p>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <IconClock />
            <p className={`text-xs ${expirado ? 'text-red-500' : 'text-amber-600'}`}>
              {expirado
                ? 'Convite expirado'
                : `Expira em ${formatDate(convite.expires_at)}`}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0 ml-4">
        <RoleBadge role={convite.role} />
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-amber-50 text-amber-700 border-amber-200">
          Pendente
        </span>
      </div>
    </div>
  );
}

// ─── Estado vazio ─────────────────────────────────────────────────────────────

function EstadoVazio() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center px-6">
      <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
        <IconUsers />
      </div>
      <h3 className="text-base font-semibold text-gray-900">Nenhum membro na equipe</h3>
      <p className="mt-1 text-sm text-gray-500 max-w-xs">
        Convide colaboradores para ajudá-lo a gerenciar produtos e pedidos.
      </p>
    </div>
  );
}

// ─── Tipo de alerta ───────────────────────────────────────────────────────────

type AlertType = 'success' | 'error';

interface AlertState {
  type: AlertType;
  message: string;
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function EquipePage() {
  const [membros, setMembros] = useState<User[]>([]);
  const [convitesPendentes, setConvitesPendentes] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<AlertState | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  const [membroParaRemover, setMembroParaRemover] = useState<User | null>(null);
  const [removendo, setRemovendoId] = useState(false);

  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(t);
  }, [alert]);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const [equipe, me] = await Promise.all([listarEquipe(), getMe()]);
      setMembros(equipe?.membros ?? equipe?.data?.membros ?? []);
      setConvitesPendentes(equipe?.convites_pendentes ?? equipe?.data?.convites_pendentes ?? []);
      setCurrentUser(me);
      setIsOwner(me.role === 'tenant_owner' || me.role === 'super_admin');
    } catch {
      setAlert({ type: 'error', message: 'Não foi possível carregar a equipe. Tente novamente.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function handleConviteEnviado(convite: Invitation) {
    setConvitesPendentes((prev) => [convite, ...prev]);
  }

  async function handleConfirmarRemocao() {
    if (!membroParaRemover) return;
    setRemovendoId(true);
    try {
      await removerMembro(membroParaRemover.id);
      setMembros((prev) => prev.filter((m) => m.id !== membroParaRemover.id));
      setAlert({ type: 'success', message: `${membroParaRemover.name} foi removido da equipe.` });
      setMembroParaRemover(null);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setAlert({
        type: 'error',
        message: axiosErr?.response?.data?.message ?? 'Não foi possível remover o membro. Tente novamente.',
      });
    } finally {
      setRemovendoId(false);
    }
  }

  const totalMembros = membros.length;
  const convitesPendentesAtivos = convitesPendentes.filter(
    (c) => !c.accepted_at && new Date(c.expires_at) > new Date(),
  );

  return (
    <>
      <div className="space-y-6 max-w-3xl">
        {/* Cabeçalho */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Equipe</h1>
          <p className="mt-1 text-sm text-gray-500">
            {loading
              ? 'Carregando membros da equipe...'
              : `${totalMembros} membro${totalMembros !== 1 ? 's' : ''}${
                  convitesPendentesAtivos.length > 0
                    ? ` · ${convitesPendentesAtivos.length} convite${convitesPendentesAtivos.length !== 1 ? 's' : ''} pendente${convitesPendentesAtivos.length !== 1 ? 's' : ''}`
                    : ''
                }`}
          </p>
        </div>

        {/* Alerta global */}
        {alert && (
          <div
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${
              alert.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span className="mt-0.5 flex-shrink-0">
              {alert.type === 'success' ? <IconCheck /> : <IconExclamation />}
            </span>
            {alert.message}
          </div>
        )}

        {/* Formulário de convite — apenas para owners */}
        {!loading && isOwner && (
          <FormConvite onSuccess={handleConviteEnviado} />
        )}

        {/* Lista de membros */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Membros ativos</h2>
          </div>

          <div className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <SkeletonMembro key={i} />)
            ) : membros.length === 0 ? (
              <EstadoVazio />
            ) : (
              membros.map((membro) => (
                <MembroCard
                  key={membro.id}
                  membro={membro}
                  currentUserId={currentUser?.id ?? ''}
                  isOwner={isOwner}
                  onRemover={setMembroParaRemover}
                />
              ))
            )}
          </div>
        </div>

        {/* Convites pendentes */}
        {!loading && convitesPendentes.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Convites pendentes</h2>
              <p className="mt-0.5 text-sm text-gray-500">
                Convites enviados que ainda não foram aceitos.
              </p>
            </div>

            <div className="divide-y divide-gray-100">
              {convitesPendentes.map((convite) => (
                <ConviteCard key={convite.id} convite={convite} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal de confirmação */}
      {membroParaRemover && (
        <ModalRemover
          membro={membroParaRemover}
          onConfirm={handleConfirmarRemocao}
          onCancel={() => setMembroParaRemover(null)}
          loading={removendo}
        />
      )}
    </>
  );
}
