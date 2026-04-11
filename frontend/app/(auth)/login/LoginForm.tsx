'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { login } from '@/services/auth';
import { isAxiosError } from 'axios';

interface FieldErrors {
  email?: string[];
  password?: string[];
}

export default function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGlobalError(null);
    setFieldErrors({});
    setLoading(true);

    try {
      const user = await login({ email, password });
      router.push(user.role === 'super_admin' ? '/admin' : '/painel');
    } catch (err) {
      if (isAxiosError(err)) {
        if (!err.response) {
          setGlobalError('Não foi possível conectar ao servidor. Verifique sua conexão.');
          return;
        }

        const status = err.response?.status;

        if (status === 422) {
          const errors = err.response?.data?.errors as FieldErrors | undefined;
          if (errors) {
            setFieldErrors(errors);
          } else {
            setGlobalError('Dados inválidos. Verifique os campos e tente novamente.');
          }
        } else if (status === 401) {
          setGlobalError('E-mail ou senha incorretos.');
        } else {
          setGlobalError('Ocorreu um erro inesperado. Tente novamente em instantes.');
        }
      } else {
        setGlobalError('Não foi possível concluir o login. Tente novamente em instantes.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-bold text-gray-900">Entrar na plataforma</h1>
        <p className="text-sm text-gray-500">Acesse o painel da sua loja</p>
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
              'w-full px-3 py-2 border rounded-lg text-sm transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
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
            Senha
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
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
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
              Entrando...
            </>
          ) : (
            'Entrar'
          )}
        </button>
      </div>

      <p className="text-center text-sm text-gray-500 space-x-4">
        <a href="/esqueci-senha" className="text-indigo-600 hover:text-indigo-700 hover:underline">
          Esqueci minha senha
        </a>
        <a href="/cadastro" className="text-indigo-600 hover:text-indigo-700 hover:underline">
          Criar conta
        </a>
      </p>
    </form>
  );
}
