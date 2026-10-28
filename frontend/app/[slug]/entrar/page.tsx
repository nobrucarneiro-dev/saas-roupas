'use client';

import { useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import Link from 'next/link';
import { isAxiosError } from 'axios';

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconArrowLeft({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function EntrarPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const lojaSlug = params?.slug as string;
  const redirect = searchParams?.get('redirect') || '';

  const [aba, setAba] = useState<'entrar' | 'cadastrar'>('entrar');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');

  const { login, registro } = useCustomerAuth(lojaSlug);

  // Form entrar
  const [emailLogin, setEmailLogin] = useState('');
  const [senhaLogin, setSenhaLogin] = useState('');

  // Form cadastrar
  const [nome, setNome] = useState('');
  const [emailCadastro, setEmailCadastro] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senhaCadastro, setSenhaCadastro] = useState('');
  const [senhaConfirmacao, setSenhaConfirmacao] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    setLoading(true);

    try {
      await login({ email: emailLogin, password: senhaLogin });
      
      if (redirect) {
        router.push(`/${lojaSlug}/${redirect}`);
      } else {
        router.push(`/${lojaSlug}`);
      }
    } catch (error: unknown) {
      const message = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;
      setErro(message || 'Erro ao fazer login. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCadastro(e: React.FormEvent) {
    e.preventDefault();
    setErro('');

    if (senhaCadastro !== senhaConfirmacao) {
      setErro('As senhas não coincidem.');
      return;
    }

    if (senhaCadastro.length < 8) {
      setErro('A senha deve ter no mínimo 8 caracteres.');
      return;
    }

    setLoading(true);

    try {
      await registro({
        name: nome,
        email: emailCadastro,
        phone: telefone,
        password: senhaCadastro,
        password_confirmation: senhaConfirmacao,
      });

      if (redirect) {
        router.push(`/${lojaSlug}/${redirect}`);
      } else {
        router.push(`/${lojaSlug}`);
      }
    } catch (error: unknown) {
      const message = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;
      setErro(message || 'Erro ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Voltar */}
        <Link
          href={`/${lojaSlug}`}
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
        >
          <IconArrowLeft className="size-4" />
          Voltar para a loja
        </Link>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          {/* Abas */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => {
                setAba('entrar');
                setErro('');
              }}
              className={`flex-1 py-4 text-sm font-semibold transition-colors ${
                aba === 'entrar'
                  ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/30'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Entrar
            </button>
            <button
              onClick={() => {
                setAba('cadastrar');
                setErro('');
              }}
              className={`flex-1 py-4 text-sm font-semibold transition-colors ${
                aba === 'cadastrar'
                  ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/30'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Criar conta
            </button>
          </div>

          {/* Conteúdo */}
          <div className="p-6">
            {erro && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
                {erro}
              </div>
            )}

            {aba === 'entrar' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="email-login" className="block text-sm font-medium text-gray-700 mb-1.5">
                    E-mail
                  </label>
                  <input
                    id="email-login"
                    type="email"
                    value={emailLogin}
                    onChange={(e) => setEmailLogin(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="seu@email.com"
                  />
                </div>

                <div>
                  <label htmlFor="senha-login" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Senha
                  </label>
                  <input
                    id="senha-login"
                    type="password"
                    value={senhaLogin}
                    onChange={(e) => setSenhaLogin(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="••••••••"
                  />
                  <div className="mt-2 text-right">
                    <Link
                      href={`/${lojaSlug}/esqueci-senha`}
                      className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      Esqueci minha senha
                    </Link>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-colors"
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCadastro} className="space-y-4">
                <div>
                  <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Nome completo
                  </label>
                  <input
                    id="nome"
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="Seu nome"
                  />
                </div>

                <div>
                  <label htmlFor="email-cadastro" className="block text-sm font-medium text-gray-700 mb-1.5">
                    E-mail
                  </label>
                  <input
                    id="email-cadastro"
                    type="email"
                    value={emailCadastro}
                    onChange={(e) => setEmailCadastro(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="seu@email.com"
                  />
                </div>

                <div>
                  <label htmlFor="telefone" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Telefone (WhatsApp)
                  </label>
                  <input
                    id="telefone"
                    type="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <label htmlFor="senha-cadastro" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Senha
                  </label>
                  <input
                    id="senha-cadastro"
                    type="password"
                    value={senhaCadastro}
                    onChange={(e) => setSenhaCadastro(e.target.value)}
                    required
                    minLength={8}
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="Mínimo 8 caracteres"
                  />
                </div>

                <div>
                  <label htmlFor="senha-confirmacao" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Confirmar senha
                  </label>
                  <input
                    id="senha-confirmacao"
                    type="password"
                    value={senhaConfirmacao}
                    onChange={(e) => setSenhaConfirmacao(e.target.value)}
                    required
                    minLength={8}
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="Repita a senha"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-colors"
                >
                  {loading ? 'Criando conta...' : 'Criar conta'}
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="text-xs text-gray-400 text-center mt-6">
          Ao continuar, você concorda com os termos de uso da plataforma.
        </p>
      </div>
    </div>
  );
}
