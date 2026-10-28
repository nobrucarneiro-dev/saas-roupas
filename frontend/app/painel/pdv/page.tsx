'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Product, ProductVariant } from '@/types';
import { buscarProdutosPdv, finalizarVendaPdv, type PosSalePayload } from '@/services/pos';

interface CartLine {
  key: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default function PdvPage() {
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PosSalePayload['payment_method']>('pix');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      buscarProdutosPdv(search)
        .then(setProducts)
        .catch(() => setMessage({ type: 'error', text: 'Não foi possível carregar os produtos.' }))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const subtotal = useMemo(() => cart.reduce((total, line) => total + line.product.price * line.quantity, 0), [cart]);
  const total = Math.max(0, subtotal - discount);

  function add(product: Product, variant?: ProductVariant) {
    const key = `${product.id}:${variant?.id ?? 'simple'}`;
    const available = variant?.stock ?? product.stock;
    setCart((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) {
        if (existing.quantity >= available) return current;
        return current.map((line) => line.key === key ? { ...line, quantity: line.quantity + 1 } : line);
      }
      return [...current, { key, product, variant, quantity: 1 }];
    });
  }

  function changeQuantity(key: string, quantity: number) {
    setCart((current) => current
      .map((line) => line.key === key ? { ...line, quantity: Math.min(quantity, line.variant?.stock ?? line.product.stock) } : line)
      .filter((line) => line.quantity > 0));
  }

  async function finish() {
    if (!cart.length) return;
    if (discount > subtotal) {
      setMessage({ type: 'error', text: 'O desconto não pode ultrapassar o subtotal.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const order = await finalizarVendaPdv({
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.replace(/\D/g, '') || undefined,
        payment_method: paymentMethod,
        discount,
        items: cart.map((line) => ({
          product_id: line.product.id,
          variant_id: line.variant?.id,
          size: line.variant?.size,
          color: line.variant?.color,
          quantity: line.quantity,
        })),
      });
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount(0);
      setMessage({ type: 'success', text: `Venda ${order.id.slice(0, 8)} finalizada. Estoque atualizado.` });
      setProducts(await buscarProdutosPdv(search));
    } catch (error: unknown) {
      const apiMessage = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      setMessage({ type: 'error', text: apiMessage ?? 'Não foi possível finalizar a venda.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Venda no balcão</h1>
        <p className="mt-1 text-sm text-gray-500">Registre a venda presencial e dê baixa no mesmo estoque da loja online.</p>
      </div>

      {message && <div className={`rounded-xl border px-4 py-3 text-sm ${message.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>{message.text}</div>}

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <section className="space-y-4">
          <input value={search} onChange={(event) => setSearch(event.target.value)} autoFocus placeholder="Buscar por nome, SKU ou código de barras" className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200" />
          {loading ? <p className="text-sm text-gray-500">Carregando produtos...</p> : (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {products.map((product) => (
                <article key={product.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                  <p className="font-semibold text-gray-900">{product.name}</p>
                  <p className="mt-1 text-sm font-bold text-orange-600">{money.format(product.price)}</p>
                  <p className="mt-1 text-xs text-gray-500">{product.sku ? `SKU ${product.sku} · ` : ''}{product.stock} em estoque</p>
                  {product.inventory_type === 'variants' ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(product.variants ?? []).filter((variant) => variant.active !== false && variant.stock > 0).map((variant) => (
                        <button key={variant.id} type="button" onClick={() => add(product, variant)} className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-orange-300 hover:bg-orange-50">
                          {[variant.size, variant.color].filter(Boolean).join(' / ')} ({variant.stock})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button type="button" onClick={() => add(product)} className="mt-3 w-full rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600">Adicionar</button>
                  )}
                </article>
              ))}
              {!products.length && <p className="text-sm text-gray-500">Nenhum produto com estoque encontrado.</p>}
            </div>
          )}
        </section>

        <aside className="h-fit space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm xl:sticky xl:top-6">
          <h2 className="font-bold text-gray-900">Resumo da venda</h2>
          <div className="space-y-3">
            {cart.map((line) => (
              <div key={line.key} className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
                <div className="min-w-0"><p className="truncate text-sm font-medium text-gray-900">{line.product.name}</p><p className="text-xs text-gray-500">{[line.variant?.size, line.variant?.color].filter(Boolean).join(' / ')}</p></div>
                <div className="flex items-center gap-2"><input type="number" min="0" value={line.quantity} onChange={(event) => changeQuantity(line.key, Number(event.target.value))} className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-center text-sm" /><span className="w-20 text-right text-sm font-semibold">{money.format(line.product.price * line.quantity)}</span></div>
              </div>
            ))}
            {!cart.length && <p className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">Adicione produtos para iniciar.</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Nome do cliente (opcional)" className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm" />
            <input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="Telefone (opcional)" className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm" />
            <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PosSalePayload['payment_method'])} className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm">
              <option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="debit_card">Cartão de débito</option><option value="credit_card">Cartão de crédito</option><option value="other">Outro</option>
            </select>
            <label className="text-xs font-medium text-gray-600">Desconto (R$)<input type="number" min="0" step="0.01" value={discount || ''} onChange={(event) => setDiscount(Math.max(0, Number(event.target.value)))} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm" /></label>
          </div>

          <div className="space-y-1 border-t border-gray-200 pt-4 text-sm"><div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{money.format(subtotal)}</span></div><div className="flex justify-between text-gray-500"><span>Desconto</span><span>- {money.format(discount)}</span></div><div className="flex justify-between pt-2 text-lg font-bold text-gray-900"><span>Total</span><span>{money.format(total)}</span></div></div>
          <button type="button" disabled={!cart.length || saving} onClick={finish} className="w-full rounded-xl bg-orange-500 px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Finalizando...' : 'Finalizar venda'}</button>
          <p className="text-center text-xs text-gray-400">Comprovante fiscal não incluído nesta versão.</p>
        </aside>
      </div>
    </div>
  );
}
