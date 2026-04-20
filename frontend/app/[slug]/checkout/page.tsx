'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCarrinho } from '@/hooks/useCarrinho';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { criarPreferenciaMercadoPago, buscarCep, type Endereco } from '@/services/checkout';
import type { Tenant, ShippingOption } from '@/types';
import { getInfoLoja } from '@/services/lojaPublica';
import { formatBRL, toFloat, formatCEP } from '@/lib/formatters';
import ShippingCalculator from '@/components/loja/ShippingCalculator';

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
  const { items, totalValor, limparCarrinho } = useCarrinho(lojaSlug);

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

  // Frete
  const [freteSelecionado, setFreteSelecionado] = useState<ShippingOption | null>(null);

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

  // Redirecionar se não estiver logado
  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push(`/${lojaSlug}/entrar?redirect=checkout`);
    }
  }, [authLoading, isLoggedIn, lojaSlug, router]);

  // Redirecionar se carrinho vazio
  useEffect(() => {
    if (!authLoading && items.length === 0) {
      router.push(`/${lojaSlug}/produtos`);
    }
  }, [items, authLoading, lojaSlug, router]);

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

    // Validações
    if (!cep || !rua || !numero || !bairro || !cidade || !estado) {
      setErro('Preencha todos os campos do endereço.');
      return;
    }

    if (!freteSelecionado) {
      setErro('Selecione uma opção de frete para continuar.');
      return;
    }

    if (items.length === 0) {
      setErro('Seu carrinho está vazio.');
      return;
    }

    setProcessandoPagamento(true);

    try {
      const preferencia = await criarPreferenciaMercadoPago(lojaSlug, {
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
        
        // Dados de frete
        shipping_method: freteSelecionado.name,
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
      });

      // Salvar endereço e order_id no localStorage para recuperar depois
      localStorage.setItem(`checkout_endereco_${lojaSlug}`, JSON.stringify({
        cep, rua, numero, complemento, bairro, cidade, estado,
      }));
      localStorage.setItem(`checkout_order_id_${lojaSlug}`, preferencia.order_id);

      window.location.href = preferencia.init_point;
    } catch (error: any) {
      setErro(error.response?.data?.message || 'Erro ao processar pagamento. Tente novamente.');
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

  if (!isLoggedIn || items.length === 0) {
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
            <div className="space-y-2 text-sm">
              <p><span className="font-medium text-gray-600">Nome:</span> {customer?.name}</p>
              <p><span className="font-medium text-gray-600">E-mail:</span> {customer?.email}</p>
              <p><span className="font-medium text-gray-600">Telefone:</span> {customer?.phone}</p>
            </div>
          </div>

          {/* Endereço de entrega */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Endereço de entrega</h2>

            {erro && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
                {erro}
              </div>
            )}

            <div className="space-y-4">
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
              items={items.map((item) => ({
                product_id: item.product_id,
                quantity: item.quantity,
              }))}
              cep={cep}
              onShippingSelect={setFreteSelecionado}
              selectedShipping={freteSelecionado}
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
            <button
              onClick={handleFinalizarCompra}
              disabled={processandoPagamento || !freteSelecionado}
              className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 text-base font-bold bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <IconCreditCard className="size-6" />
              {processandoPagamento ? 'Processando...' : 'Pagar com Mercado Pago'}
            </button>

            <p className="text-xs text-gray-400 text-center mt-4 leading-relaxed">
              Você será redirecionado para o ambiente seguro do Mercado Pago.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
