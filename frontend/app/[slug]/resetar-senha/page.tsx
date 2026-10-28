'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { customerResetPassword } from '@/services/customerAuth';

export default function CustomerResetPasswordPage() {
  const { slug } = useParams<{ slug: string }>();
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    setToken(searchParams.get('token') ?? '');
    setEmail(searchParams.get('email') ?? '');
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!token) {
      setError('Este link está incompleto. Solicite um novo link de recuperação.');
      return;
    }

    if (password !== confirmation) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      await customerResetPassword(slug, {
        token,
        email,
        password,
        password_confirmation: confirmation,
      });
      setSuccess(true);
    } catch {
      setError('O link é inválido ou expirou. Solicite um novo link.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900">Criar nova senha</h1>

        {success ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              Senha redefinida com sucesso.
            </p>
            <Link href={`/${slug}/entrar`} className="block text-center font-medium text-indigo-600 hover:underline">
              Entrar na loja
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <label className="block text-sm font-medium text-gray-700">
              E-mail
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 focus:ring-2 focus:ring-indigo-500" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Nova senha
              <input type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 focus:ring-2 focus:ring-indigo-500" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Confirmar senha
              <input type="password" required minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1.5 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 focus:ring-2 focus:ring-indigo-500" />
            </label>
            <button disabled={loading} className="w-full rounded-lg bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700 disabled:bg-gray-300">
              {loading ? 'Salvando...' : 'Redefinir senha'}
            </button>
            <Link href={`/${slug}/esqueci-senha`} className="block text-center text-sm text-gray-600 hover:underline">
              Solicitar outro link
            </Link>
          </form>
        )}
      </div>
    </main>
  );
}
