import type { Metadata } from 'next';
import Link from 'next/link';

type VerificarEmailPageProps = {
  searchParams?: Promise<{
    status?: string;
    motivo?: string;
  }>;
};

export const metadata: Metadata = {
  title: 'Verificação de e-mail',
};

export default async function VerificarEmailPage({ searchParams }: VerificarEmailPageProps) {
  const params = await searchParams;
  const isErro = params?.status === 'erro';

  if (isErro) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <div className="text-5xl" aria-hidden="true">
            ❌
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Link inválido ou expirado.</h1>
          <p className="text-sm text-gray-500">
            Solicite um novo convite ao administrador da sua loja.
          </p>
        </div>

        <Link
          href="/login"
          className="block w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-medium rounded-lg transition-colors text-center"
        >
          Voltar ao login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="text-5xl" aria-hidden="true">
          ✅
        </div>
        <h1 className="text-2xl font-bold text-gray-900">E-mail verificado com sucesso!</h1>
      </div>

      <Link
        href="/painel"
        className="block w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-medium rounded-lg transition-colors text-center"
      >
        Ir para o painel
      </Link>
    </div>
  );
}
