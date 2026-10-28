'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login } from '@/services/auth';
import { isAxiosError } from 'axios';
import { Logo } from '@/components/Logo';

interface FieldErrors {
  email?: string[];
  password?: string[];
}

function IconEnvelope() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  );
}

function Bandeirinhas() {
  const colors = ['#F97316', '#FACC15', '#8B5CF6', '#F97316', '#FACC15', '#8B5CF6', '#F97316', '#FACC15'];
  return (
    <div className="absolute top-0 left-0 right-0 h-12 overflow-hidden">
      <div className="flex justify-around">
        {colors.map((color, i) => (
          <svg key={i} width="40" height="48" viewBox="0 0 40 48" className="opacity-80">
            <polygon points="0,0 40,0 20,40" fill={color} />
            <line x1="20" y1="0" x2="20" y2="48" stroke="#FFFFFF" strokeWidth="1" opacity="0.3" />
          </svg>
        ))}
      </div>
    </div>
  );
}

function PadraoGeometrico() {
  return (
    <div className="absolute inset-0 overflow-hidden opacity-5">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <rect x="10" y="10" width="40" height="40" fill="none" stroke="white" strokeWidth="1" transform="rotate(45 30 30)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
    </div>
  );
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
    <div className="flex" style={{ height: '100vh', overflow: 'hidden' }}>

      {/* ========== COLUNA ESQUERDA ========== */}
      <div className="hidden lg:flex lg:w-[45%] relative bg-gradient-to-br from-[#1E1B4B] via-[#312e81] to-[#4C1D95] overflow-hidden">
        <Bandeirinhas />
        <PadraoGeometrico />

        <div className="relative z-10 flex flex-col w-full px-10 py-12">
          {/* Topo */}
          <div className="space-y-3 pt-12">
            <Logo variant="light" size="lg" />
            <p className="text-[#FACC15] text-lg font-medium">
              A Feira da Madrugada agora online
            </p>
          </div>

          {/* Meio — bullets centralizados */}
          <div className="flex-1 flex flex-col justify-center">
            <div className="space-y-8">
              {[
                { icon: '🏪', title: 'Sua loja no ar em minutos', desc: 'Configure seu catálogo e comece a vender' },
                { icon: '📦', title: 'Catálogo organizado', desc: 'Gerencie produtos, estoque e preços' },
                { icon: '💬', title: 'Vendas pelo WhatsApp', desc: 'Seus clientes compram direto do chat' },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <span className="text-3xl">{item.icon}</span>
                  <div>
                    <p className="text-white font-semibold text-lg">{item.title}</p>
                    <p className="text-gray-300 text-sm">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rodapé */}
          <div className="border-t border-white/10 pt-6">
            <p className="text-gray-400 text-sm">
              ✨ Mais de <span className="text-[#FACC15] font-semibold">500 lojistas</span> já vendem online
            </p>
          </div>
        </div>
      </div>

      {/* ========== COLUNA DIREITA ========== */}
      <div className="flex-1 bg-white flex flex-col">

        {/* Logo mobile — topo fixo */}
        <div className="lg:hidden p-6">
          <Logo variant="dark" size="sm" />
        </div>

        {/* Área central — cresce e centraliza o card */}
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
              <form onSubmit={handleSubmit} noValidate className="space-y-6">

                <div className="space-y-1">
                  <h1 className="text-3xl font-bold text-gray-900">Entrar na plataforma</h1>
                  <p className="text-sm text-gray-500">Acesse o painel da sua loja</p>
                </div>

                {globalError && (
                  <div role="alert" className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    {globalError}
                  </div>
                )}

                <div className="space-y-4">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      E-mail
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <IconEnvelope />
                      </div>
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
                          'w-full pl-10 pr-4 py-3 border rounded-lg text-sm transition-all duration-200',
                          'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
                          'placeholder:text-gray-400 text-gray-900',
                          fieldErrors.email ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white',
                          loading ? 'opacity-60 cursor-not-allowed' : '',
                        ].join(' ')}
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="text-xs text-red-600">{fieldErrors.email[0]}</p>
                    )}
                  </div>

                  {/* Senha */}
                  <div className="space-y-1.5">
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                      Senha
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <IconLock />
                      </div>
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
                          'w-full pl-10 pr-4 py-3 border rounded-lg text-sm transition-all duration-200',
                          'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500',
                          'placeholder:text-gray-400 text-gray-900',
                          fieldErrors.password ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white',
                          loading ? 'opacity-60 cursor-not-allowed' : '',
                        ].join(' ')}
                      />
                    </div>
                    {fieldErrors.password && (
                      <p className="text-xs text-red-600">{fieldErrors.password[0]}</p>
                    )}
                  </div>

                  {/* Botão */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                  >
                    {loading ? (
                      <>
                        <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                        Entrando...
                      </>
                    ) : (
                      'Entrar'
                    )}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-sm">
                  <Link href="/esqueci-senha" className="text-orange-600 hover:text-orange-700 hover:underline font-medium transition-colors">
                    Esqueci minha senha
                  </Link>
                  <span className="hidden sm:block text-gray-300">•</span>
                  <Link href="/cadastro" className="text-orange-600 hover:text-orange-700 hover:underline font-medium transition-colors">
                    Criar conta
                  </Link>
                </div>

              </form>
            </div>
          </div>
        </div>

        {/* Footer — fora do flex-1, sempre no rodapé */}
        <div className="py-4 text-center">
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} Feirafy. Todos os direitos reservados.
          </p>
        </div>

      </div>
    </div>
  );
}
