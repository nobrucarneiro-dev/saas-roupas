'use client';

import { useState } from 'react';
import { calcularFrete, type ShippingOption } from '@/services/shipping';
import { formatBRL } from '@/lib/formatters';
import { isAxiosError } from 'axios';
import type { Tenant } from '@/types';

interface ShippingCalculatorProps {
  lojaSlug: string;
  tenant: Tenant | null;
  items: Array<{
    product_id: string;
    quantity: number;
  }>;
  cep: string;
  onShippingSelect: (option: ShippingOption | null) => void;
  selectedShipping: ShippingOption | null;
  onInvalidProducts: (productIds: string[]) => void;
}

interface ShippingErrorResponse {
  message?: string;
  error_code?: string;
  data?: {
    missing_product_ids?: string[];
  };
}

function IconTruck({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.125-1.125v-3.75m0 0A2.25 2.25 0 0019.5 7.5h-1.875m-12.75 0h16.5" />
    </svg>
  );
}

function IconClock({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconCheck({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

export default function ShippingCalculator({
  lojaSlug,
  tenant,
  items,
  cep,
  onShippingSelect,
  selectedShipping,
  onInvalidProducts,
}: ShippingCalculatorProps) {
  const [opcoes, setOpcoes] = useState<ShippingOption[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [calculado, setCalculado] = useState(false);
  const opcoesSimples: ShippingOption[] = [
    ...(tenant?.shipping_pickup_enabled ? [{ id: 'pickup', method: 'pickup' as const, name: 'Retirada no local', company: tenant.name, price: 0, delivery_time: 0, custom_delivery_time: 0, delivery_range: { min: 0, max: 0 }, description: tenant.shipping_pickup_address || 'Combine os detalhes da retirada com a loja.' }] : []),
    ...(tenant?.shipping_local_enabled ? [{ id: 'local', method: 'local' as const, name: 'Entrega local', company: tenant.name, price: tenant.shipping_local_fee ?? 0, delivery_time: 1, custom_delivery_time: 1, delivery_range: { min: 1, max: 1 }, description: 'Entrega local com preço fixo.' }] : []),
    ...(tenant?.shipping_arrange_enabled ? [{ id: 'arrange', method: 'arrange' as const, name: 'Entrega a combinar', company: tenant.name, price: 0, delivery_time: 0, custom_delivery_time: 0, delivery_range: { min: 0, max: 0 }, description: 'Prazo e valor combinados pelo WhatsApp.' }] : []),
  ];
  const opcoesExibidas = [...opcoesSimples, ...opcoes].filter((option, index, all) => all.findIndex((item) => item.id === option.id) === index);

  async function handleCalcularFrete() {
    if (!cep || cep.replace(/\D/g, '').length !== 8) {
      setErro('Informe um CEP válido para calcular o frete.');
      return;
    }

    if (items.length === 0) {
      setErro('Adicione produtos ao carrinho para calcular o frete.');
      return;
    }

    setCarregando(true);
    setErro('');
    setOpcoes([]);
    setCalculado(false);
    onShippingSelect(null);

    async function calcularComItens(itensParaCalculo: typeof items) {
      return calcularFrete(lojaSlug, {
        destination_cep: cep,
        items: itensParaCalculo,
      });
    }

    try {
      const resultado = await calcularComItens(items);

      if (resultado.options.length === 0) {
        setErro('Nenhuma opção de frete disponível para este CEP.');
      } else {
        setOpcoes(resultado.options);
        setCalculado(true);
      }
    } catch (error: unknown) {
      const responseData = isAxiosError<ShippingErrorResponse>(error)
        ? error.response?.data
        : undefined;
      const missingProductIds = responseData?.data?.missing_product_ids ?? [];

      if (responseData?.error_code === 'products_unavailable' && missingProductIds.length > 0) {
        onInvalidProducts(missingProductIds);
        const itensDisponiveis = items.filter((item) => !missingProductIds.includes(item.product_id));

        // Carrinhos antigos podem conter IDs de produtos removidos. Recalcula uma vez
        // com o restante para que um item obsoleto não esconda o frete dos demais.
        if (itensDisponiveis.length > 0) {
          try {
            const resultado = await calcularComItens(itensDisponiveis);
            if (resultado.options.length > 0) {
              setOpcoes(resultado.options);
              setCalculado(true);
              return;
            }
          } catch {
            // A mensagem abaixo explica a correção necessária ao comprador.
          }
        }

        setErro('Alguns produtos do carrinho não estão mais disponíveis. O carrinho foi atualizado; confira os itens e tente novamente.');
      } else {
        setErro(responseData?.message || 'Erro ao calcular frete. Tente novamente.');
      }
    } finally {
      setCarregando(false);
    }
  }

  function handleSelectOption(opcao: ShippingOption) {
    onShippingSelect(opcao);
  }

  return (
    <div className="space-y-4">
      {/* Botão calcular frete */}
      {tenant?.shipping_national_enabled !== false && !calculado && (
        <button
          onClick={handleCalcularFrete}
          disabled={carregando || !cep}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
        >
          <IconTruck className="size-5" />
          {carregando ? 'Calculando frete...' : 'Calcular frete nacional'}
        </button>
      )}

      {/* Mensagem de erro */}
      {erro && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
          {erro}
        </div>
      )}

      {/* Opções de frete */}
      {opcoesExibidas.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Opções de entrega</h3>
            {tenant?.shipping_national_enabled !== false && calculado && <button
              onClick={handleCalcularFrete}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
            >Recalcular</button>}
          </div>

          {opcoesExibidas.map((opcao) => {
            const isSelected = selectedShipping?.id === opcao.id;
            
            return (
              <button
                key={opcao.id}
                onClick={() => handleSelectOption(opcao)}
                className={`w-full text-left p-4 border-2 rounded-lg transition-all ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <IconTruck className="size-4 text-gray-500 flex-shrink-0" />
                      <p className="font-semibold text-gray-900">
                        {opcao.name} - {opcao.company}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-1.5 text-sm text-gray-600">
                      <IconClock className="size-3.5" />
                      <span>{opcao.description ?? `Entrega em até ${opcao.delivery_time} ${opcao.delivery_time === 1 ? 'dia útil' : 'dias úteis'}`}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <p className="text-lg font-bold text-gray-900">
                      {formatBRL(opcao.price)}
                    </p>
                    
                    {isSelected && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-600 text-white text-xs font-medium rounded-full">
                        <IconCheck className="size-3" />
                        Selecionado
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {!selectedShipping && (
            <p className="text-xs text-amber-600 text-center py-2">
              Selecione uma opção de entrega para continuar
            </p>
          )}
        </div>
      )}
    </div>
  );
}
