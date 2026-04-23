'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Tenant, LojaForm } from '@/types';
import { buscarLoja, atualizarLoja } from '@/services/loja';
import { getMe } from '@/services/auth';

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconStorefront() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
    </svg>
  );
}

function IconLink() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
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

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonField() {
  return (
    <div className="animate-pulse space-y-1.5">
      <div className="h-4 w-24 bg-gray-200 rounded" />
      <div className="h-10 w-full bg-gray-100 rounded-lg" />
    </div>
  );
}

function SkeletonForm() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <SkeletonField />
        <SkeletonField />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <SkeletonField />
        <SkeletonField />
      </div>
      <div className="flex justify-end">
        <div className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse" />
      </div>
    </div>
  );
}

// ─── Campo de formulário ──────────────────────────────────────────────────────

interface FieldProps {
  label: string;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, hint, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

// ─── Badge de status da loja ──────────────────────────────────────────────────

function StatusBadge({ active }: { active: boolean }) {
  if (active) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Loja ativa
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      Loja suspensa
    </span>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────

type AlertType = 'success' | 'error';

interface AlertState {
  type: AlertType;
  message: string;
}

export default function LojaPage() {
  const [loja, setLoja] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  const [form, setForm] = useState<LojaForm>({
    name: '',
    whatsapp: '',
    instagram: '',
    shipping_origin_cep: '',
  });

  const [errors, setErrors] = useState<Partial<LojaForm>>({});

  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => setAlert(null), 5000);
    return () => clearTimeout(t);
  }, [alert]);

  const carregarDados = useCallback(async () => {
    setLoading(true);
    try {
      const [lojaData, meData] = await Promise.all([buscarLoja(), getMe()]);
      setLoja(lojaData);
      setForm({
        name: lojaData.name,
        whatsapp: lojaData.whatsapp,
        instagram: lojaData.instagram,
        shipping_origin_cep: lojaData.shipping_origin_cep || '',
      });
      setIsOwner(meData.role === 'tenant_owner' || meData.role === 'super_admin');
    } catch {
      setAlert({ type: 'error', message: 'Não foi possível carregar os dados da loja.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function validate(): boolean {
    const next: Partial<LojaForm> = {};

    if (!form.name.trim()) {
      next.name = 'Nome da loja é obrigatório.';
    }

    if (!form.whatsapp.trim()) {
      next.whatsapp = 'WhatsApp é obrigatório.';
    } else if (!/^\d{10,15}$/.test(form.whatsapp.replace(/\D/g, ''))) {
      next.whatsapp = 'Informe apenas números com DDI (ex: 5511999999999).';
    }

    if (form.instagram && !/^@?[\w.]+$/.test(form.instagram)) {
      next.instagram = 'Instagram inválido. Use apenas letras, números e pontos.';
    }

    if (!form.shipping_origin_cep.trim()) {
      next.shipping_origin_cep = 'CEP de origem é obrigatório para cálculo de frete.';
    } else if (!/^\d{8}$/.test(form.shipping_origin_cep.replace(/\D/g, ''))) {
      next.shipping_origin_cep = 'CEP inválido. Use apenas 8 dígitos.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setAlert(null);

    try {
      const instagram = form.instagram.startsWith('@')
        ? form.instagram
        : form.instagram
        ? `@${form.instagram}`
        : '';

      const atualizado = await atualizarLoja({
        name: form.name.trim(),
        whatsapp: form.whatsapp.replace(/\D/g, ''),
        instagram,
        shipping_origin_cep: form.shipping_origin_cep.replace(/\D/g, ''),
      });

      setLoja(atualizado);
      setForm({
        name: atualizado.name,
        whatsapp: atualizado.whatsapp,
        instagram: atualizado.instagram,
        shipping_origin_cep: atualizado.shipping_origin_cep || '',
      });
      setAlert({ type: 'success', message: 'Dados da loja atualizados com sucesso!' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setAlert({
        type: 'error',
        message: axiosErr?.response?.data?.message ?? 'Erro ao salvar. Tente novamente.',
      });
    } finally {
      setSaving(false);
    }
  }

  const publicUrl = loja ? `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://feirafy.com.br'}/${loja.slug}` : '';

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Minha Loja</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie as informações públicas da sua loja.
          </p>
        </div>
        {loja && <StatusBadge active={loja.active} />}
      </div>

      {/* Alerta */}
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

      {/* Card principal */}
      <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
        {/* Link público */}
        {loja && (
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-500 min-w-0">
              <IconStorefront />
              <span className="font-medium text-gray-700">Link público:</span>
            </div>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 font-medium truncate min-w-0 transition-colors"
            >
              <IconLink />
              <span className="truncate">{publicUrl}</span>
            </a>
          </div>
        )}

        {/* Formulário */}
        <div className="px-6 py-6">
          {loading ? (
            <SkeletonForm />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* Nome da loja */}
                <Field
                  label="Nome da loja"
                  hint="Nome exibido publicamente no catálogo."
                >
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    disabled={!isOwner || saving}
                    placeholder="Ex: Loja do Pai"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border transition-colors outline-none
                      ${errors.name ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300' : 'border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'}
                      ${!isOwner ? 'bg-gray-50 cursor-not-allowed text-gray-500' : 'bg-white'}
                    `}
                  />
                  {errors.name && (
                    <p className="text-xs text-red-600 mt-1">{errors.name}</p>
                  )}
                </Field>

                {/* Slug (imutável) */}
                <Field
                  label="Slug (URL)"
                  hint="Identificador único da loja. Imutável após criação."
                >
                  <div className="relative">
                    <input
                      type="text"
                      value={loja?.slug ?? ''}
                      disabled
                      readOnly
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium select-none">
                      fixo
                    </span>
                  </div>
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* WhatsApp */}
                <Field
                  label="WhatsApp"
                  hint="Número com DDI, apenas dígitos. Ex: 5511999999999"
                >
                  <input
                    type="tel"
                    name="whatsapp"
                    value={form.whatsapp}
                    onChange={handleChange}
                    disabled={!isOwner || saving}
                    placeholder="5511999999999"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border transition-colors outline-none
                      ${errors.whatsapp ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300' : 'border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'}
                      ${!isOwner ? 'bg-gray-50 cursor-not-allowed text-gray-500' : 'bg-white'}
                    `}
                  />
                  {errors.whatsapp && (
                    <p className="text-xs text-red-600 mt-1">{errors.whatsapp}</p>
                  )}
                </Field>

                {/* Instagram */}
                <Field
                  label="Instagram"
                  hint="@ da loja no Instagram. Ex: @lojadopai"
                >
                  <input
                    type="text"
                    name="instagram"
                    value={form.instagram}
                    onChange={handleChange}
                    disabled={!isOwner || saving}
                    placeholder="@lojadopai"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border transition-colors outline-none
                      ${errors.instagram ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300' : 'border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'}
                      ${!isOwner ? 'bg-gray-50 cursor-not-allowed text-gray-500' : 'bg-white'}
                    `}
                  />
                  {errors.instagram && (
                    <p className="text-xs text-red-600 mt-1">{errors.instagram}</p>
                  )}
                </Field>
              </div>

              {/* CEP de origem - importante para frete */}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Field
                  label="CEP de origem"
                  hint="CEP de onde os produtos serão enviados. Obrigatório para cálculo de frete."
                >
                  <input
                    type="text"
                    name="shipping_origin_cep"
                    value={form.shipping_origin_cep}
                    onChange={handleChange}
                    disabled={!isOwner || saving}
                    placeholder="12345678"
                    maxLength={9}
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border transition-colors outline-none
                      ${errors.shipping_origin_cep ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300' : 'border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'}
                      ${!isOwner ? 'bg-gray-50 cursor-not-allowed text-gray-500' : 'bg-white'}
                    `}
                  />
                  {errors.shipping_origin_cep && (
                    <p className="text-xs text-red-600 mt-1">{errors.shipping_origin_cep}</p>
                  )}
                </Field>
              </div>

              {/* Aviso para tenant_member */}
              {!isOwner && (
                <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
                  <IconExclamation />
                  <span>Apenas o proprietário pode editar os dados da loja.</span>
                </div>
              )}

              {/* Ações */}
              {isOwner && (
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={carregarDados}
                    disabled={saving}
                    className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50"
                  >
                    Descartar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      'Salvar alterações'
                    )}
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Informação adicional */}
      {!loading && loja && (
        <p className="text-xs text-gray-400 text-center">
          Loja criada em{' '}
          {loja.created_at && new Date(loja.created_at).getTime() > 0
            ? new Intl.DateTimeFormat('pt-BR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              }).format(new Date(loja.created_at))
            : 'Data não disponível'}
        </p>
      )}
    </div>
  );
}
