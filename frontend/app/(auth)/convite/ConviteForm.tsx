'use client';

import { useState, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { aceitarConvite } from '@/services/auth';
import { isAxiosError } from 'axios';

interface FieldErrors {
  token?: string[];
  name?: string[];
  password?: string[];
  password_confirmation?: string[];
}

type FormState = 'idle' | 'loading' | 'success';

export default function ConviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') ?? '';

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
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
      await aceitarConvite({
        token: tokenFromUrl,
        name,
        password,
        password_confirmation: passwordConfirmation,
      });
      setFormState('success');
      router.push('/painel');
    } catch (err) {
      setFormState('idle');

      if (isAxiosError(err)) {
        const status = err.response?.status;

        if (status === 422) {
          const errors = err.response?.data?.errors as FieldErrors | undefined;
          if (errors) {
            setFieldErrors(errors);
            if (errors.token) {
              setGlobalError('Este convite é inválido ou já expirou. Solicite um novo convite ao administrador.');
            }
          } else {
            setGlobalError('Dados inválidos. Verifique os campos e tente novamente.');
          }
        } else if (status === 404 || status === 410) {
          setGlobalError('Este convite não foi encontrado ou já foi utilizado. Solicite um novo convite.');
        } else {
          setGlobalError('Ocorreu um erro inesperado. Tente novamente em instantes.');
        }
      } else {
        setGlobalError('Não foi possível conectar ao servidor. Verifique sua conexão.');
      }
    }
  }

  if (!tokenFromUrl) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-gray-900">Link inválido</h1>
          <p className="text-sm text-gray-500">
            Este link de convite é inválido ou está incompleto
          </p>
        </div>

        <div
          role="alert"
          className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 text-center"
        >
          Solicite um novo convite ao administrador da plataforma.
        </div>

        <Link
          href="/login"
          className="block w-full py-2.5 px-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-sm font-medium rounded-lg transition-colors text-center"
        >
          Ir para o login
        </Link>
      </div>
    );
  }

  if (formState === 'success') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-gray-900">Conta criada!</h1>
          <p className="text-sm text-gray-500">
            Redirecionando para o painel...
          </p>
        </div>

        <div
          role="status"
          className="px-4 py-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 text-center"
        >
          <span className="block font-medium mb-1">Bem-vindo(a)!</span>
          Sua conta foi criada com sucesso. Você será redirecionado em instantes.
        </div>

        <div className="flex justify-center">
          <span className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold text-gray-900">Você foi convidado!</h1>
        <p className="text-sm text-gray-500">
          Complete seu cadastro para acessar a plataforma
        </p>
      </div>

      {globalError && (
        <div role="alert" className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {globalError}
        </div>
      )}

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
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
            disabled={loading}
            className={[
              'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
              fieldErrors.name
                ? 'border-red-400 bg-red-50 text-gray-900'
                : 'border-gray-300 bg-white text-gray-900',
              loading ? 'opacity-60 cursor-not-allowed' : '',
            ].join(' ')}
          />
          {fieldErrors.name && (
            <p className="text-xs text-red-600">{fieldErrors.name[0]}</p>
          )}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            disabled={loading}
            className={[
              'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
              fieldErrors.password
                ? 'border-red-400 bg-red-50 text-gray-900'
                : 'border-gray-300 bg-white text-gray-900',
              loading ? 'opacity-60 cursor-not-allowed' : '',
            ].join(' ')}
          />
          {fieldErrors.password && (
            <p className="text-xs text-red-600">{fieldErrors.password[0]}</p>
          )}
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
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            placeholder="••••••••"
            disabled={loading}
            className={[
              'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
              fieldErrors.password_confirmation
                ? 'border-red-400 bg-red-50 text-gray-900'
                : 'border-gray-300 bg-white text-gray-900',
              loading ? 'opacity-60 cursor-not-allowed' : '',
            ].join(' ')}
          />
          {fieldErrors.password_confirmation && (
            <p className="text-xs text-red-600">{fieldErrors.password_confirmation[0]}</p>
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
              Criando conta...
            </>
          ) : (
            'Criar conta e acessar'
          )}
        </button>
      </div>

      <p className="text-center text-sm text-gray-500">
        Já tem conta?{' '}
        <Link href="/login" className="text-orange-600 hover:text-orange-700 hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
