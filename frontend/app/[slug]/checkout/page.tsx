'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCarrinho } from '@/hooks/useCarrinho';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { criarPreferenciaMercadoPago, buscarCep, type Endereco, type PreferenciaMercadoPago } from '@/services/checkout';
import type { Tenant, ShippingOption } from '@/types';
import { getInfoLoja } from '@/services/lojaPublica';
import { formatBRL, toFloat, formatCEP } from '@/lib/formatters';
import ShippingCalculator from '@/components/loja/ShippingCalculator';
import { isAxiosError } from 'axios';
import { getTrackingContext, trackFunnelEvent } from '@/services/funnelAnalytics';

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconArrowLeft({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function IconCreditCard({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
  );
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const lojaSlug = params?.slug as string;

  const { customer, isLoggedIn, loading: authLoading } = useCustomerAuth(lojaSlug);
  const { items, totalValor, removerProdutos, limparCarrinho } = useCarrinho(lojaSlug);

  const [loja, setLoja] = useState<Tenant | null>(null);
  const [loadingLoja, setLoadingLoja] = useState(true);

  // Endereço
  const [cep, setCep] = useState('');
  const [rua, setRua] = useState('');
  const [numero, setNumero] = useState('');
  const [complemento, setComplemento] = useState('');
  const [bairro, setBairro] = useState('');
  const [cidade, setCidade] = useState('');
  const [estado, setEstado] = useState('');
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erroCep, setErroCep] = useState('');

  const [processandoPagamento, setProcessandoPagamento] = useState(false);
  const [erro, setErro] = useState('');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');

  // Frete
  const [freteSelecionado, setFreteSelecionado] = useState<ShippingOption | null>(null);
  const [formaPagamento, setFormaPagamento] = useState<'pix' | 'checkout'>('pix');
  const [pixGerado, setPixGerado] = useState<PreferenciaMercadoPago | null>(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const checkoutTracked = useRef(false);

  // Carregar loja
  useEffect(() => {
    if (!lojaSlug) return;
    getInfoLoja(lojaSlug)
      .then((data) => {
        setLoja(data);
        
        // Verificar se é plano plus
        if (data.subscription?.plan !== 'plus') {
          router.push(`/${lojaSlug}`);
        }
      })
      .catch(() => {
        router.push(`/${lojaSlug}`);
      })
      .finally(() => setLoadingLoja(false));
  }, [lojaSlug, router]);

  useEffect(() => {
    if (customer) {
      setNome(customer.name || '');
      setEmail(customer.email || '');
      setTelefone(customer.phone || '');
    }
  }, [customer]);

  // Redirecionar se carrinho vazio
  useEffect(() => {
    if (!authLoading && items.length === 0 && !pixGerado) {
      router.push(`/${lojaSlug}/produtos`);
    }
  }, [items, authLoading, lojaSlug, router, pixGerado]);

  useEffect(() => {
    if (authLoading || items.length === 0 || checkoutTracked.current) return;
    checkoutTracked.current = true;
    trackFunnelEvent(lojaSlug, 'checkout_start').catch(() => {});
  }, [authLoading, isLoggedIn, items.length, lojaSlug]);

  async function handleBuscarCep() {
    const cepLimpo = cep.replace(/\D/g, '');
    
    if (cepLimpo.length !== 8) {
      setErroCep('CEP inválido');
      return;
    }

    setBuscandoCep(true);
    setErroCep('');

    try {
      const endereco = await buscarCep(lojaSlug, cepLimpo);
      setRua(endereco.rua);
      setBairro(endereco.bairro);
      setCidade(endereco.cidade);
      setEstado(endereco.estado);
    } catch {
      setErroCep('CEP não encontrado');
    } finally {
      setBuscandoCep(false);
    }
  }

  async function handleFinalizarCompra() {
    setErro('');

    if (!freteSelecionado) {
      setErro('Selecione uma opção de frete para continuar.');
      return;
    }

    if (freteSelecionado.method !== 'pickup' && (!cep || !rua || !numero || !bairro || !cidade || !estado)) {
      setErro('Preencha todos os campos do endereço.');
      return;
    }

    if (items.length === 0) {
      setErro('Seu carrinho está vazio.');
      return;
    }

    if (!isLoggedIn && (!nome.trim() || !email.trim() || !telefone.trim())) {
      setErro('Preencha nome, e-mail e telefone para continuar.');
      return;
    }

    setProcessandoPagamento(true);

    try {
      const preferencia = await criarPreferenciaMercadoPago(lojaSlug, {
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          variant_id: item.variant_id,
          size: item.size,
          color: item.color,
        })),
        ...(isLoggedIn ? {} : {
          customer_name: nome.trim(),
          customer_email: email.trim(),
          customer_phone: telefone.trim(),
        }),
        
        // Dados de frete
        shipping_method: freteSelecionado.method ?? 'national',
        shipping_service: freteSelecionado.name,
        shipping_cost: freteSelecionado.price,
        shipping_delivery_days: freteSelecionado.delivery_time,
        shipping_company: freteSelecionado.company,
        
        // Endereço de entrega
        shipping_cep: cep,
        shipping_rua: rua,
        shipping_numero: numero,
        shipping_complemento: complemento,
        shipping_bairro: bairro,
        shipping_cidade: cidade,
        shipping_estado: estado,
        ...getTrackingContext(lojaSlug),
        payment_method: formaPagamento,
      });

      // Salvar endereço e order_id no localStorage para recuperar depois
      localStorage.setItem(`checkout_endereco_${lojaSlug}`, JSON.stringify({
        cep, rua, numero, complemento, bairro, cidade, estado,
      }));
      localStorage.setItem(`checkout_order_id_${lojaSlug}`, preferencia.order_id);
      if (!isLoggedIn) localStorage.setItem(`checkout_phone_${lojaSlug}`, telefone.trim());

      if (preferencia.payment_type === 'pix' && preferencia.qr_code) {
        setPixGerado(preferencia);
        limparCarrinho();
        return;
      }

      if (!preferencia.init_point) throw new Error('Link de pagamento não retornado.');
      window.location.href = preferencia.init_point;
    } catch (error: unknown) {
      const message = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;
      setErro(message || 'Erro ao processar pagamento. Tente novamente.');
      setProcessandoPagamento(false);
    }
  }

  if (authLoading || loadingLoja) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
          <p className="mt-4 text-gray-600">Carregando checkout...</p>
        </div>
      </div>
    );
  }

  if (pixGerado?.qr_code) {
    const qrImage = pixGerado.qr_code_base64
      ? `data:image/png;base64,${pixGerado.qr_code_base64}`
      : null;
    const shareText = encodeURIComponent(`Pix do pedido ${pixGerado.order_id}\n\nCopia e cola:\n${pixGerado.qr_code}`);

    return (
      <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-[#dce8df] bg-white p-6 text-center shadow-[0_18px_55px_rgba(41,75,50,0.10)] sm:p-8">
          <span className="mb-3 inline-block text-xs font-bold uppercase tracking-[0.18em] text-[#6f9f7c]">Pedido reservado</span>
          <h1 className="text-3xl font-black tracking-tight text-[#1b1d1b]">Pague com Pix</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">Seu estoque está reservado por 30 minutos. A confirmação acontece automaticamente.</p>
          {qrImage && <img src={qrImage} alt="QR Code Pix" className="mx-auto my-6 size-64 rounded-2xl border border-gray-100" />}
          <div className="mt-5 rounded-xl bg-[#f5f8f6] p-3 text-left">
            <p className="mb-1 text-xs font-semibold text-gray-500">Pix copia e cola</p>
            <p className="line-clamp-3 break-all font-mono text-xs text-gray-700">{pixGerado.qr_code}</p>
          </div>
          <button type="button" onClick={async () => { await navigator.clipboard.writeText(pixGerado.qr_code!); setPixCopiado(true); }}
            className="mt-4 w-full rounded-xl bg-[#171717] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#2b2b2b]">
            {pixCopiado ? 'Código copiado!' : 'Copiar código Pix'}
          </button>
          <a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-[#9fc1a7] bg-[#eef7f0] px-5 py-3 text-sm font-bold text-[#31543a]">
            Compartilhar pelo WhatsApp
          </a>
          <p className="mt-5 text-xs text-gray-400">Pedido: {pixGerado.order_id}</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
      >
        <IconArrowLeft className="size-4" />
        Voltar
      </button>

      <h1 className="text-3xl font-bold text-gray-900 mb-8">Finalizar compra</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Coluna principal (endereço) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Dados do cliente */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Dados do cliente</h2>
            {isLoggedIn ? <div className="space-y-2 text-sm">
              <p><span className="font-medium text-gray-600">Nome:</span> {customer?.name}</p>
              <p><span className="font-medium text-gray-600">E-mail:</span> {customer?.email}</p>
              <p><span className="font-medium text-gray-600">Telefone:</span> {customer?.phone}</p>
            </div> : <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cliente-nome" className="block text-sm font-medium text-gray-700 mb-1.5">Nome</label>
                <input id="cliente-nome" value={nome} onChange={(e) => setNome(e.target.value)} className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label htmlFor="cliente-email" className="block text-sm font-medium text-gray-700 mb-1.5">E-mail</label>
                <input id="cliente-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label htmlFor="cliente-telefone" className="block text-sm font-medium text-gray-700 mb-1.5">Telefone</label>
                <input id="cliente-telefone" type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg text-sm" />
              </div>
            </div>}
          </div>

          {/* Endereço de entrega */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">{freteSelecionado?.method === 'pickup' ? 'Retirada no local' : 'Endereço de entrega'}</h2>

            {freteSelecionado?.method === 'pickup' && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                Você não precisa informar endereço. A loja confirmará os detalhes da retirada após o pagamento.
              </p>
            )}

            {erro && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
                {erro}
              </div>
            )}

            <div className={freteSelecionado?.method === 'pickup' ? 'hidden' : 'space-y-4'}>
              {/* CEP */}
              <div>
                <label htmlFor="cep" className="block text-sm font-medium text-gray-700 mb-1.5">
                  CEP
                </label>
                <div className="flex gap-2">
                  <input
                    id="cep"
                    type="text"
                    value={cep}
                    onChange={(e) => {
                      setCep(formatCEP(e.target.value));
                      setErroCep('');
                    }}
                    maxLength={9}
                    placeholder="00000-000"
                    className="flex-1 px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                  <button
                    onClick={handleBuscarCep}
                    disabled={buscandoCep || cep.replace(/\D/g, '').length !== 8}
                    className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 text-gray-700 font-medium rounded-lg transition-colors"
                  >
                    {buscandoCep ? 'Buscando...' : 'Buscar'}
                  </button>
                </div>
                {erroCep && <p className="mt-1 text-xs text-red-500">{erroCep}</p>}
              </div>

              {/* Rua */}
              <div>
                <label htmlFor="rua" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Rua
                </label>
                <input
                  id="rua"
                  type="text"
                  value={rua}
                  onChange={(e) => setRua(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Número e complemento */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="numero" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Número
                  </label>
                  <input
                    id="numero"
                    type="text"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="complemento" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Complemento
                  </label>
                  <input
                    id="complemento"
                    type="text"
                    value={complemento}
                    onChange={(e) => setComplemento(e.target.value)}
                    placeholder="Opcional"
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              {/* Bairro */}
              <div>
                <label htmlFor="bairro" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Bairro
                </label>
                <input
                  id="bairro"
                  type="text"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Cidade e estado */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cidade" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Cidade
                  </label>
                  <input
                    id="cidade"
                    type="text"
                    value={cidade}
                    onChange={(e) => setCidade(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="estado" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Estado
                  </label>
                  <input
                    id="estado"
                    type="text"
                    value={estado}
                    onChange={(e) => setEstado(e.target.value)}
                    required
                    maxLength={2}
                    placeholder="SP"
                    className="w-full px-4 py-2.5 text-gray-900 bg-white border border-gray-300 rounded-lg placeholder:text-gray-400 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Cálculo de frete */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Opções de entrega</h2>
            
            <ShippingCalculator
              lojaSlug={lojaSlug}
              tenant={loja}
              items={items.map((item) => ({
                product_id: item.product_id,
                quantity: item.quantity,
              }))}
              cep={cep}
              onShippingSelect={setFreteSelecionado}
              selectedShipping={freteSelecionado}
              onInvalidProducts={removerProdutos}
            />
          </div>
        </div>

        {/* Coluna lateral (resumo) */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-20">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Resumo do pedido</h2>

            {/* Itens */}
            <ul className="space-y-3 mb-6 max-h-60 overflow-y-auto">
              {items.map((item) => (
                <li key={`${item.product_id}__${item.size ?? ''}`} className="flex justify-between text-sm">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{item.product_name}</p>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {item.size && <span>Tamanho: {item.size} • </span>}
                      <span>Qtd: {item.quantity}</span>
                    </div>
                  </div>
                  <p className="font-semibold text-gray-900 ml-3">
                    {formatBRL(toFloat(item.product_price) * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            {/* Total */}
            <div className="border-t border-gray-200 pt-4 mb-6 space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-gray-600">Subtotal</span>
                <span className="font-semibold text-gray-900">{formatBRL(totalValor)}</span>
              </div>
              
              {freteSelecionado && (
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium text-gray-600">Frete ({freteSelecionado.name})</span>
                  <span className="font-semibold text-gray-900">{formatBRL(freteSelecionado.price)}</span>
                </div>
              )}
              
              <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                <span className="text-sm font-medium text-gray-600">Total</span>
                <span className="text-2xl font-bold text-gray-900">
                  {formatBRL(totalValor + (freteSelecionado?.price || 0))}
                </span>
              </div>
            </div>

            {/* Botão pagar */}
            <div className="mb-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Forma de pagamento</p>
              <button type="button" onClick={() => setFormaPagamento('pix')}
                className={`w-full rounded-xl border p-3 text-left ${formaPagamento === 'pix' ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-gray-200'}`}>
                <span className="block text-sm font-bold text-gray-900">Pix — aprovação rápida</span>
                <span className="text-xs text-gray-500">QR Code e código copia e cola nesta tela</span>
              </button>
              <button type="button" onClick={() => setFormaPagamento('checkout')}
                className={`w-full rounded-xl border p-3 text-left ${formaPagamento === 'checkout' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200'}`}>
                <span className="block text-sm font-bold text-gray-900">Cartão e outras opções</span>
                <span className="text-xs text-gray-500">Pagamento no ambiente do Mercado Pago</span>
              </button>
            </div>

            <button
              onClick={handleFinalizarCompra}
              disabled={processandoPagamento || !freteSelecionado}
              className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 text-base font-bold bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <IconCreditCard className="size-6" />
              {processandoPagamento ? 'Processando...' : formaPagamento === 'pix' ? 'Gerar Pix' : 'Continuar para pagamento'}
            </button>

            <p className="text-xs text-gray-400 text-center mt-4 leading-relaxed">
              {formaPagamento === 'pix' ? 'O pedido será confirmado automaticamente após o pagamento.' : 'Você será redirecionado para o ambiente seguro do Mercado Pago.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
