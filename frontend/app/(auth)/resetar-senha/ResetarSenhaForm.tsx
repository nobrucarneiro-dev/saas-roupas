'use client';

import { useState, FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { resetarSenha } from '@/services/auth';
import { isAxiosError } from 'axios';

interface FieldErrors {
  token?: string[];
  email?: string[];
  password?: string[];
  password_confirmation?: string[];
}

type FormState = 'idle' | 'loading' | 'success';

export default function ResetarSenhaForm() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') ?? '';
  const emailFromUrl = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(emailFromUrl);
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
      await resetarSenha({
        token: tokenFromUrl,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      setFormState('success');
    } catch (err) {
      setFormState('idle');

      if (isAxiosError(err)) {
        const status = err.response?.status;

        if (status === 422) {
          const errors = err.response?.data?.errors as FieldErrors | undefined;
          if (errors) {
            setFieldErrors(errors);
            if (errors.token) {
              setGlobalError('Este link de redefinição é inválido ou já expirou. Solicite um novo link.');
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

  if (formState === 'success') {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Senha redefinida!</h1>
          <p className="text-sm text-gray-500">
            Sua nova senha foi salva com sucesso
          </p>
        </div>

        <div
          role="status"
          className="px-4 py-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 text-center"
        >
          <span className="block font-medium mb-1">Tudo certo!</span>
          Agora você pode entrar com sua nova senha.
        </div>

        <Link
          href="/login"
          className="block w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-sm font-semibold rounded-lg transition-colors text-center"
        >
          Ir para o login
        </Link>
      </div>
    );
  }

  if (!tokenFromUrl) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Link inválido</h1>
          <p className="text-sm text-gray-500">
            Este link de redefinição de senha é inválido ou está incompleto
          </p>
        </div>

        <div
          role="alert"
          className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 text-center"
        >
          Solicite um novo link de recuperação de senha.
        </div>

        <Link
          href="/esqueci-senha"
          className="block w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-sm font-semibold rounded-lg transition-colors text-center"
        >
          Solicitar novo link
        </Link>

        <p className="text-center text-sm text-gray-500">
          <Link href="/login" className="text-orange-600 hover:text-orange-700 hover:underline">
            Voltar ao login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-3xl font-bold text-gray-900">Nova senha</h1>
        <p className="text-sm text-gray-500">
          Escolha uma nova senha segura para sua conta
        </p>
      </div>

      {globalError && (
        <div role="alert" className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {globalError}
          {fieldErrors.token && (
            <p className="mt-2">
              <Link
                href="/esqueci-senha"
                className="font-medium underline hover:no-underline"
              >
                Solicitar novo link
              </Link>
            </p>
          )}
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

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            Nova senha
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
              'w-full px-4 py-3 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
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
            Confirmar nova senha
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
              'w-full px-4 py-3 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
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
          className="w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              Redefinindo...
            </>
          ) : (
            'Redefinir senha'
          )}
        </button>
      </div>

      <p className="text-center text-sm text-gray-500">
        <Link href="/login" className="text-orange-600 hover:text-orange-700 hover:underline">
          Voltar ao login
        </Link>
      </p>
    </form>
  );
}
