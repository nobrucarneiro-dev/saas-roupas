'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { customerForgotPassword } from '@/services/customerAuth';

export default function CustomerForgotPasswordPage() {
  const { slug } = useParams<{ slug: string }>();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await customerForgotPassword(slug, email);
      setSent(true);
    } catch {
      setError('Não foi possível enviar o link agora. Tente novamente em instantes.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900">Recuperar senha</h1>
        <p className="mt-2 text-sm text-gray-500">
          Informe seu e-mail para receber um link de redefinição.
        </p>

        {sent ? (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              Se o e-mail estiver cadastrado, o link será enviado em breve.
            </p>
            <Link href={`/${slug}/entrar`} className="block text-center font-medium text-indigo-600 hover:underline">
              Voltar para entrar
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">E-mail</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button disabled={loading} className="w-full rounded-lg bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700 disabled:bg-gray-300">
              {loading ? 'Enviando...' : 'Enviar link'}
            </button>
            <Link href={`/${slug}/entrar`} className="block text-center text-sm text-gray-600 hover:underline">
              Voltar para entrar
            </Link>
          </form>
        )}
      </div>
    </main>
  );
}
