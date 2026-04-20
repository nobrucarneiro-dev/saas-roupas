'use client';

import { useState, FormEvent, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { cadastro } from '@/services/auth';
import { isAxiosError } from 'axios';
import type { CadastroForm } from '@/types';

const STEPS = [
  { id: 1, title: 'Conta', short: 'Conta' },
  { id: 2, title: 'Loja', short: 'Loja' },
  { id: 3, title: 'Plano', short: 'Plano' },
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'minha-loja';
}

interface FieldErrors {
  name?: string[];
  email?: string[];
  password?: string[];
  password_confirmation?: string[];
  loja_nome?: string[];
  loja_slug?: string[];
  whatsapp?: string[];
  instagram?: string[];
  plan?: string[];
}

export default function CadastroWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const [form, setForm] = useState<CadastroForm>({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    loja_nome: '',
    loja_slug: '',
    whatsapp: '',
    instagram: '',
    plan: 'basic',
  });

  const updateLojaSlug = useCallback((nome: string) => {
    setForm((prev) => ({
      ...prev,
      loja_nome: nome,
      loja_slug: slugify(nome),
    }));
  }, []);

  const handleLojaSlugChange = (value: string) => {
    setForm((prev) => ({ ...prev, loja_slug: value }));
  };

  const canGoNext = () => {
    if (step === 1) {
      return form.name.trim() && form.email.trim() && form.password.length >= 8 && form.password === form.password_confirmation;
    }
    if (step === 2) {
      return form.loja_nome.trim() && form.loja_slug.trim() && form.whatsapp.trim();
    }
    return true;
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (step < 3) {
      setStep((s) => s + 1);
      setGlobalError(null);
      setFieldErrors({});
      return;
    }

    setGlobalError(null);
    setFieldErrors({});
    setLoading(true);

    try {
      await cadastro(form);
      router.push('/painel');
    } catch (err) {
      setLoading(false);
      if (isAxiosError(err)) {
        const status = err.response?.status;
        if (status === 422) {
          const errors = err.response?.data?.errors as FieldErrors | undefined;
          if (errors) {
            setFieldErrors(errors);
            const firstField = Object.keys(errors)[0];
            if (firstField === 'name' || firstField === 'email' || firstField === 'password' || firstField === 'password_confirmation') {
              setStep(1);
            } else if (firstField === 'loja_nome' || firstField === 'loja_slug' || firstField === 'whatsapp' || firstField === 'instagram') {
              setStep(2);
            }
          } else {
            setGlobalError('Dados inválidos. Verifique os campos e tente novamente.');
          }
        } else {
          setGlobalError('Ocorreu um erro inesperado. Tente novamente em instantes.');
        }
      } else {
        setGlobalError('Não foi possível conectar ao servidor. Verifique sua conexão.');
      }
    }
  }

  const inputClass = (hasError: boolean, disabled: boolean) =>
    [
      'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
      'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
      hasError ? 'border-red-400 bg-red-50 text-gray-900' : 'border-gray-300 bg-white text-gray-900',
      disabled ? 'opacity-60 cursor-not-allowed' : '',
    ].join(' ');

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold text-gray-900">Criar sua conta</h1>
        <p className="text-sm text-gray-500">
          Cadastre sua loja em poucos passos
        </p>
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs font-medium text-gray-500">
          {STEPS.map((s) => (
            <span
              key={s.id}
              className={s.id <= step ? 'text-orange-600' : ''}
            >
              {s.short}
            </span>
          ))}
        </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-500 rounded-full transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
        </div>
      </div>

      {globalError && (
        <div role="alert" className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {globalError}
        </div>
      )}

      {/* Step 1 — Conta */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              Nome completo
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Seu nome"
              disabled={loading}
              className={inputClass(!!fieldErrors.name, loading)}
            />
            {fieldErrors.name && <p className="text-xs text-red-600">{fieldErrors.name[0]}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="seu@email.com"
              disabled={loading}
              className={inputClass(!!fieldErrors.email, loading)}
            />
            {fieldErrors.email && <p className="text-xs text-red-600">{fieldErrors.email[0]}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Senha
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="••••••••"
              disabled={loading}
              className={inputClass(!!fieldErrors.password, loading)}
            />
            {fieldErrors.password && <p className="text-xs text-red-600">{fieldErrors.password[0]}</p>}
            <p className="text-xs text-gray-400">Mínimo de 8 caracteres</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700">
              Confirmar senha
            </label>
            <input
              id="password_confirmation"
              type="password"
              autoComplete="new-password"
              required
              value={form.password_confirmation}
              onChange={(e) => setForm((p) => ({ ...p, password_confirmation: e.target.value }))}
              placeholder="••••••••"
              disabled={loading}
              className={inputClass(!!fieldErrors.password_confirmation, loading)}
            />
            {fieldErrors.password_confirmation && (
              <p className="text-xs text-red-600">{fieldErrors.password_confirmation[0]}</p>
            )}
          </div>
        </div>
      )}

      {/* Step 2 — Loja */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="loja_nome" className="block text-sm font-medium text-gray-700">
              Nome da loja
            </label>
            <input
              id="loja_nome"
              type="text"
              required
              value={form.loja_nome}
              onChange={(e) => updateLojaSlug(e.target.value)}
              placeholder="Minha Loja"
              disabled={loading}
              className={inputClass(!!fieldErrors.loja_nome, loading)}
            />
            {fieldErrors.loja_nome && <p className="text-xs text-red-600">{fieldErrors.loja_nome[0]}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="loja_slug" className="block text-sm font-medium text-gray-700">
              Endereço da loja (slug)
            </label>
            <input
              id="loja_slug"
              type="text"
              required
              value={form.loja_slug}
              onChange={(e) => handleLojaSlugChange(e.target.value)}
              placeholder="minha-loja"
              disabled={loading}
              className={inputClass(!!fieldErrors.loja_slug, loading)}
            />
            {fieldErrors.loja_slug && <p className="text-xs text-red-600">{fieldErrors.loja_slug[0]}</p>}
            <p className="text-xs text-gray-400">
              Gerado automaticamente. Sua loja ficará em: seusite.com/{form.loja_slug || 'minha-loja'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700">
              WhatsApp (com DDI)
            </label>
            <input
              id="whatsapp"
              type="tel"
              required
              value={form.whatsapp}
              onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
              placeholder="5511999999999"
              disabled={loading}
              className={inputClass(!!fieldErrors.whatsapp, loading)}
            />
            {fieldErrors.whatsapp && <p className="text-xs text-red-600">{fieldErrors.whatsapp[0]}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="instagram" className="block text-sm font-medium text-gray-700">
              Instagram
            </label>
            <input
              id="instagram"
              type="text"
              value={form.instagram}
              onChange={(e) => setForm((p) => ({ ...p, instagram: e.target.value }))}
              placeholder="@minhaloja"
              disabled={loading}
              className={inputClass(!!fieldErrors.instagram, loading)}
            />
            {fieldErrors.instagram && <p className="text-xs text-red-600">{fieldErrors.instagram[0]}</p>}
          </div>
        </div>
      )}

      {/* Step 3 — Plano */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="grid gap-4">
            {/* Basic — selecionável */}
            <label
              htmlFor="plan-basic"
              className={[
                'block p-4 rounded-xl border-2 cursor-pointer transition-all',
                form.plan === 'basic'
                  ? 'border-orange-600 bg-orange-50 ring-2 ring-orange-600/20'
                  : 'border-gray-200 bg-white hover:border-gray-300',
              ].join(' ')}
            >
              <input
                id="plan-basic"
                type="radio"
                name="plan"
                value="basic"
                checked={form.plan === 'basic'}
                onChange={() => setForm((p) => ({ ...p, plan: 'basic' }))}
                className="sr-only"
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-semibold text-gray-900">Basic</span>
                  <p className="text-sm text-gray-600 mt-1">
                    Trial de 14 dias grátis. Até 50 produtos.
                  </p>
                  <p className="text-lg font-bold text-orange-600 mt-2">Grátis</p>
                </div>
                <span className="shrink-0 w-5 h-5 rounded-full border-2 border-orange-600 flex items-center justify-center">
                  {form.plan === 'basic' && (
                    <span className="w-2 h-2 rounded-full bg-orange-600" />
                  )}
                </span>
              </div>
            </label>

            {/* Plus — desabilitado */}
            <div className="block p-4 rounded-xl border-2 border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-semibold text-gray-700">Plus</span>
                  <p className="text-sm text-gray-500 mt-1">
                    Produtos ilimitados + checkout online.
                  </p>
                  <p className="text-sm text-amber-600 font-medium mt-2">Em breve</p>
                </div>
                <span className="shrink-0 px-2 py-0.5 text-xs font-medium bg-gray-200 text-gray-600 rounded">
                  Indisponível
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            disabled={loading}
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-60"
          >
            Voltar
          </button>
        )}
        <button
          type="submit"
          disabled={loading || (step < 3 && !canGoNext())}
          className={[
            'flex-1 py-2.5 px-4 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2',
            step < 3
              ? 'bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white disabled:opacity-60 disabled:cursor-not-allowed'
              : 'bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white disabled:opacity-60 disabled:cursor-not-allowed',
          ].join(' ')}
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              Criando conta...
            </>
          ) : step < 3 ? (
            'Próximo'
          ) : (
            'Criar conta e acessar'
          )}
        </button>
      </div>

      <p className="text-center text-sm text-gray-500">
        Já tem conta?{' '}
        <a href="/login" className="text-orange-600 hover:text-orange-700 hover:underline">
          Entrar
        </a>
      </p>
    </form>
  );
}
