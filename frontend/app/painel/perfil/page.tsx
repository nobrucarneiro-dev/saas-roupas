'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { trocarSenha } from '@/services/auth';
import type { TrocarSenhaForm } from '@/types';

interface FieldErrors {
  senha_atual?: string[];
  nova_senha?: string[];
  nova_senha_confirmation?: string[];
}

function IconCheck() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4 text-green-400 flex-shrink-0">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function ToastSucesso({ visivel }: { visivel: boolean }) {
  return (
    <div
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        visivel ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      <div className="flex items-center gap-2.5 bg-gray-900 text-white text-sm font-medium px-5 py-3 rounded-2xl shadow-xl whitespace-nowrap">
        <IconCheck />
        Senha alterada com sucesso
      </div>
    </div>
  );
}

export default function PerfilPage() {
  const [form, setForm] = useState<TrocarSenhaForm>({
    senha_atual: '',
    nova_senha: '',
    nova_senha_confirmation: '',
  });
  const [saving, setSaving] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [toastVisivel, setToastVisivel] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGlobalError(null);
  }

  function showToast() {
    setToastVisivel(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisivel(false), 3000);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGlobalError(null);
    setFieldErrors({});
    setSaving(true);

    try {
      await trocarSenha(form);
      setForm({ senha_atual: '', nova_senha: '', nova_senha_confirmation: '' });
      showToast();
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;

        if (status === 422) {
          const errors = err.response?.data?.errors as FieldErrors | undefined;
          if (errors) {
            setFieldErrors(errors);
          } else {
            setGlobalError('Dados inválidos. Verifique os campos e tente novamente.');
          }
        } else {
          setGlobalError(err.response?.data?.message ?? 'Ocorreu um erro inesperado. Tente novamente em instantes.');
        }
      } else {
        setGlobalError('Não foi possível conectar ao servidor. Verifique sua conexão.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Perfil</h1>
          <p className="mt-1 text-sm text-gray-500">Gerencie as configurações da sua conta.</p>
        </div>

        <section className="bg-white rounded-xl border border-gray-200">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Alterar senha</h2>
            <p className="mt-1 text-sm text-gray-500">Use uma senha forte com pelo menos 8 caracteres.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="px-6 py-6 space-y-5">
            {globalError && (
              <div role="alert" className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {globalError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="senha_atual" className="block text-sm font-medium text-gray-700">
                Senha atual
              </label>
              <input
                id="senha_atual"
                name="senha_atual"
                type="password"
                autoComplete="current-password"
                required
                value={form.senha_atual}
                onChange={handleChange}
                disabled={saving}
                placeholder="••••••••"
                className={[
                  'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
                  'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
                  fieldErrors.senha_atual
                    ? 'border-red-400 bg-red-50 text-gray-900'
                    : 'border-gray-300 bg-white text-gray-900',
                  saving ? 'opacity-60 cursor-not-allowed' : '',
                ].join(' ')}
              />
              {fieldErrors.senha_atual && (
                <p className="text-xs text-red-600">{fieldErrors.senha_atual[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nova_senha" className="block text-sm font-medium text-gray-700">
                Nova senha
              </label>
              <input
                id="nova_senha"
                name="nova_senha"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={form.nova_senha}
                onChange={handleChange}
                disabled={saving}
                placeholder="••••••••"
                className={[
                  'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
                  'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
                  fieldErrors.nova_senha
                    ? 'border-red-400 bg-red-50 text-gray-900'
                    : 'border-gray-300 bg-white text-gray-900',
                  saving ? 'opacity-60 cursor-not-allowed' : '',
                ].join(' ')}
              />
              {fieldErrors.nova_senha && (
                <p className="text-xs text-red-600">{fieldErrors.nova_senha[0]}</p>
              )}
              <p className="text-xs text-gray-400">Mínimo de 8 caracteres.</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nova_senha_confirmation" className="block text-sm font-medium text-gray-700">
                Confirmar nova senha
              </label>
              <input
                id="nova_senha_confirmation"
                name="nova_senha_confirmation"
                type="password"
                autoComplete="new-password"
                required
                value={form.nova_senha_confirmation}
                onChange={handleChange}
                disabled={saving}
                placeholder="••••••••"
                className={[
                  'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
                  'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
                  fieldErrors.nova_senha_confirmation
                    ? 'border-red-400 bg-red-50 text-gray-900'
                    : 'border-gray-300 bg-white text-gray-900',
                  saving ? 'opacity-60 cursor-not-allowed' : '',
                ].join(' ')}
              />
              {fieldErrors.nova_senha_confirmation && (
                <p className="text-xs text-red-600">{fieldErrors.nova_senha_confirmation[0]}</p>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={saving}
                className="min-w-32 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                    Salvando...
                  </>
                ) : (
                  'Salvar'
                )}
              </button>
            </div>
          </form>
        </section>
      </div>

      <ToastSucesso visivel={toastVisivel} />
    </>
  );
}
