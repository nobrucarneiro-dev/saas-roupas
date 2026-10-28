'use client';

import { useEffect, useState } from 'react';
import { listarClientes, type CustomerSummary } from '@/services/clientes';

export default function ClientesPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      listarClientes(search).then((response) => setCustomers(response.data)).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-gray-900">Clientes</h1><p className="mt-1 text-sm text-gray-500">Histórico criado automaticamente a partir dos pedidos.</p></div>
      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou telefone"
        className="w-full max-w-md rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200" />
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="overflow-x-auto"><table className="w-full text-left">
          <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-5 py-3">Cliente</th><th className="px-5 py-3">Pedidos</th><th className="px-5 py-3">Total comprado</th><th className="px-5 py-3">Último pedido</th><th className="px-5 py-3" /></tr></thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">Carregando…</td></tr> : customers.length === 0 ? <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">Nenhum cliente encontrado.</td></tr> : customers.map((customer) => (
              <tr key={customer.phone} className="hover:bg-orange-50"><td className="px-5 py-4"><p className="text-sm font-semibold text-gray-900">{customer.name}</p><p className="text-xs text-gray-500">{customer.phone}</p></td><td className="px-5 py-4 text-sm text-gray-700">{customer.orders_count}</td><td className="px-5 py-4 text-sm font-semibold text-gray-900">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(customer.total_spent)}</td><td className="px-5 py-4 text-sm text-gray-500">{new Date(customer.last_order_at).toLocaleDateString('pt-BR')}</td><td className="px-5 py-4"><a href={`https://wa.me/${customer.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá, ${customer.name}! Tudo bem?`)}`} target="_blank" rel="noreferrer" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">WhatsApp</a></td></tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </div>
  );
}
