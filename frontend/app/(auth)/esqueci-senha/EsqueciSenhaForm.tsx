'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { esqueciSenha } from '@/services/auth';
import { isAxiosError } from 'axios';

interface FieldErrors {
  email?: string[];
}

type FormState = 'idle' | 'loading' | 'success';

export default function EsqueciSenhaForm() {
  const [email, setEmail] = useState('');
  const [formState, setFormState] = useState<FormState>('idle');
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const loading = formState === 'loading';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGlobalError(null);
    setFieldErrors({});
    setFormState('loading');

    try {
      await esqueciSenha({ email });
      setFormState('success');
    } catch (err) {
      setFormState('idle');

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
          setGlobalError('Ocorreu um erro inesperado. Tente novamente em instantes.');
        }
      } else {
        setGlobalError('Não foi possível conectar ao servidor. Verifique sua conexão.');
      }
    }
  }

  if (formState === 'success') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Verifique seu e-mail</h1>
          <p className="text-sm text-gray-500">
            Se houver uma conta com esse endereço, enviaremos um link para redefinir sua senha
          </p>
        </div>

        <div
          role="status"
          className="px-4 py-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 text-center"
        >
          <span className="block font-medium mb-1">Link enviado!</span>
          Verifique a caixa de entrada de{' '}
          <span className="font-medium">{email}</span>.
          O link expira em 60 minutos.
        </div>

        <p className="text-center text-sm text-gray-500">
          Não recebeu?{' '}
          <button
            type="button"
            onClick={() => {
              setFormState('idle');
              setEmail('');
            }}
            className="text-orange-600 hover:text-orange-700 hover:underline"
          >
            Tentar novamente
          </button>
        </p>

        <p className="text-center text-sm text-gray-500">
          <Link href="/login" className="text-indigo-600 hover:text-indigo-700 hover:underline">
            Voltar ao login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-3xl font-bold text-gray-900">Recuperar senha</h1>
        <p className="text-sm text-gray-500">
          Informe seu e-mail e enviaremos um link para redefinir sua senha
        </p>
      </div>

      {globalError && (
        <div role="alert" className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {globalError}
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            disabled={loading}
            className={[
              'w-full px-4 py-3 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
              fieldErrors.email
                ? 'border-red-400 bg-red-50 text-gray-900'
                : 'border-gray-300 bg-white text-gray-900',
              loading ? 'opacity-60 cursor-not-allowed' : '',
            ].join(' ')}
          />
          {fieldErrors.email && (
            <p className="text-xs text-red-600">{fieldErrors.email[0]}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              Enviando...
            </>
          ) : (
            'Enviar link de recuperação'
          )}
        </button>
      </div>

      <p className="text-center text-sm text-gray-500">
        Lembrou a senha?{' '}
        <Link href="/login" className="text-orange-600 hover:text-orange-700 hover:underline">
          Voltar ao login
        </Link>
      </p>
    </form>
  );
}
