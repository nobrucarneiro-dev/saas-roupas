import Link from 'next/link';

export default function PedidoSucessoPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl">
          ✅
        </div>

        <h1 className="text-2xl font-bold text-gray-900">Pagamento confirmado!</h1>
        <p className="mt-2 text-sm text-gray-500">Seu pedido está sendo processado.</p>

        <Link
          href="/painel/pedidos"
          className="mt-7 inline-flex w-full items-center justify-center px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
        >
          Ver meus pedidos
        </Link>
      </div>
    </div>
  );
}
