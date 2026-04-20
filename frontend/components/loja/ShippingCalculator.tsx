'use client';

import { useState } from 'react';
import { calcularFrete, type ShippingOption } from '@/services/shipping';
import { formatBRL } from '@/lib/formatters';

interface ShippingCalculatorProps {
  lojaSlug: string;
  items: Array<{
    product_id: string;
    quantity: number;
  }>;
  cep: string;
  onShippingSelect: (option: ShippingOption | null) => void;
  selectedShipping: ShippingOption | null;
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
  items,
  cep,
  onShippingSelect,
  selectedShipping,
}: ShippingCalculatorProps) {
  const [opcoes, setOpcoes] = useState<ShippingOption[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [calculado, setCalculado] = useState(false);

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

    try {
      const resultado = await calcularFrete(lojaSlug, {
        destination_cep: cep,
        items,
      });

      if (resultado.options.length === 0) {
        setErro('Nenhuma opção de frete disponível para este CEP.');
      } else {
        setOpcoes(resultado.options);
        setCalculado(true);
      }
    } catch (error: any) {
      setErro(error.response?.data?.message || 'Erro ao calcular frete. Tente novamente.');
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
      {!calculado && (
        <button
          onClick={handleCalcularFrete}
          disabled={carregando || !cep}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
        >
          <IconTruck className="size-5" />
          {carregando ? 'Calculando frete...' : 'Calcular frete'}
        </button>
      )}

      {/* Mensagem de erro */}
      {erro && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
          {erro}
        </div>
      )}

      {/* Opções de frete */}
      {calculado && opcoes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Opções de entrega</h3>
            <button
              onClick={handleCalcularFrete}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Recalcular
            </button>
          </div>

          {opcoes.map((opcao) => {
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
                      <span>
                        Entrega em até {opcao.delivery_time} {opcao.delivery_time === 1 ? 'dia útil' : 'dias úteis'}
                      </span>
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
