'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCarrinho, CarrinhoItem } from '@/hooks/useCarrinho';
import { registrarPedidoPublico } from '@/services/lojaPublica';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import type { Tenant } from '@/types';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// ─── Gerador de mensagem WhatsApp com todos os itens ──────────────────────────

function gerarMensagemCarrinho(items: CarrinhoItem[], lojaSlug: string): string {
  const linhas: string[] = ['Olá! Gostaria de fazer o seguinte pedido:', ''];

  items.forEach((item, i) => {
    linhas.push(`*${i + 1}. ${item.product_name}*`);
    if (item.size) linhas.push(`   Tamanho: ${item.size}`);
    linhas.push(`   Qtd: ${item.quantity}`);
    linhas.push(`   Preço unitário: ${formatCurrency(item.product_price)}`);
    linhas.push(`   Subtotal: ${formatCurrency(item.product_price * item.quantity)}`);
    linhas.push('');
  });

  const total = items.reduce((acc, i) => acc + i.product_price * i.quantity, 0);
  linhas.push(`*Total do pedido: ${formatCurrency(total)}*`);
  linhas.push('');

  if (typeof window !== 'undefined') {
    linhas.push(`Ver loja: ${window.location.origin}/${lojaSlug}/produtos`);
    linhas.push('');
  }

  linhas.push('Poderia confirmar disponibilidade e forma de pagamento?');

  return encodeURIComponent(linhas.join('\n'));
}

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconX({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function IconTrash({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.75}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  );
}

function IconWhatsApp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function IconCartEmpty({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
      />
    </svg>
  );
}

// ─── Item do carrinho ─────────────────────────────────────────────────────────

function ItemCarrinho({
  item,
  onRemover,
}: {
  item: CarrinhoItem;
  onRemover: () => void;
}) {
  return (
    <li className="flex gap-3 py-4 border-b border-gray-100 last:border-0">
      {/* Imagem */}
      <div className="w-16 h-16 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100">
        {item.imagem ? (
          <img
            src={item.imagem}
            alt={item.product_name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <IconCartEmpty className="size-7" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 leading-snug truncate">
          {item.product_name}
        </p>
        <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-gray-500">
          {item.size && <span>Tamanho: {item.size}</span>}
          <span>Qtd: {item.quantity}</span>
        </div>
        <p className="mt-1.5 text-sm font-bold text-indigo-600">
          {formatCurrency(item.product_price * item.quantity)}
        </p>
        {item.quantity > 1 && (
          <p className="text-[11px] text-gray-400">
            {formatCurrency(item.product_price)} × {item.quantity}
          </p>
        )}
      </div>

      {/* Remover */}
      <button
        onClick={onRemover}
        aria-label={`Remover ${item.product_name} do carrinho`}
        className="flex-shrink-0 self-start mt-0.5 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
      >
        <IconTrash className="size-4" />
      </button>
    </li>
  );
}

// ─── Botão Checkout PLUS ──────────────────────────────────────────────────────

function BotaoCheckoutPlus({ lojaSlug, disabled }: { lojaSlug: string; disabled: boolean }) {
  const router = useRouter();
  const { isLoggedIn, loading } = useCustomerAuth(lojaSlug);

  const handleCheckout = () => {
    if (!isLoggedIn) {
      router.push(`/${lojaSlug}/entrar?redirect=checkout`);
      return;
    }
    router.push(`/${lojaSlug}/checkout`);
  };

  return (
    <button
      onClick={handleCheckout}
      disabled={disabled || loading}
      className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 text-base font-bold bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100 text-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
      </svg>
      {loading ? 'Carregando...' : isLoggedIn ? 'Finalizar compra' : 'Entrar para comprar'}
    </button>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface CartDrawerProps {
  lojaSlug: string;
  tenant: Tenant | null;
  isOpen: boolean;
  onClose: () => void;
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function CartDrawer({ lojaSlug, tenant, isOpen, onClose }: CartDrawerProps) {
  const { items, totalItens, totalValor, removerItem, limparCarrinho } = useCarrinho(lojaSlug);
  const drawerRef = useRef<HTMLDivElement>(null);
  const [isRegistrandoPedido, setIsRegistrandoPedido] = useState(false);

  const isPlanPlus = tenant?.subscription?.plan === 'plus';
  const whatsapp = tenant?.whatsapp;

  // Fecha ao pressionar Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Bloqueia scroll do body enquanto drawer está aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  async function handleEnviarWhatsApp() {
    if (!whatsapp || items.length === 0 || isRegistrandoPedido) return;

    setIsRegistrandoPedido(true);

    try {
      await registrarPedidoPublico(lojaSlug, {
        customer_name: 'Cliente WhatsApp',
        customer_phone: 'nao_informado',
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      });
    } catch {
      // Não bloqueia o fluxo de compra por erro ao registrar no backend.
    } finally {
      const mensagem = gerarMensagemCarrinho(items, lojaSlug);
      window.open(`https://wa.me/${whatsapp}?text=${mensagem}`, '_blank', 'noopener,noreferrer');
      setIsRegistrandoPedido(false);
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Painel lateral */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Carrinho de compras"
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-sm bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-gray-900 text-lg leading-none">Carrinho</h2>
            {totalItens > 0 && (
              <p className="text-xs text-gray-500 mt-0.5">
                {totalItens} {totalItens === 1 ? 'item' : 'itens'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {items.length > 0 && (
              <button
                onClick={limparCarrinho}
                className="text-xs text-gray-400 hover:text-red-500 px-2 py-1.5 rounded-lg hover:bg-red-50 transition-colors font-medium"
              >
                Limpar tudo
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Fechar carrinho"
              className="p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <IconX className="size-5" />
            </button>
          </div>
        </div>

        {/* Lista de itens */}
        <div className="flex-1 overflow-y-auto px-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <IconCartEmpty className="size-16 text-gray-200 mb-4" />
              <p className="text-gray-500 font-medium">Seu carrinho está vazio</p>
              <p className="text-xs text-gray-400 mt-1">
                Adicione produtos para continuar
              </p>
            </div>
          ) : (
            <ul>
              {items.map((item) => (
                <ItemCarrinho
                  key={`${item.product_id}__${item.size ?? ''}`}
                  item={item}
                  onRemover={() => removerItem(item.product_id, item.size)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Rodapé com total e botão WhatsApp */}
        {items.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-5 space-y-4 bg-white">
            {/* Resumo de valores */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 font-medium">Total</span>
              <span className="text-xl font-extrabold text-gray-900">
                {formatCurrency(totalValor)}
              </span>
            </div>

            {/* Botão Checkout (PLUS) ou WhatsApp (BASIC) */}
            {isPlanPlus ? (
              <>
                <BotaoCheckoutPlus lojaSlug={lojaSlug} disabled={false} />
                <p className="text-[11px] text-gray-400 text-center leading-relaxed">
                  Pagamento seguro via Mercado Pago
                </p>
              </>
            ) : whatsapp ? (
              <>
                <button
                  onClick={handleEnviarWhatsApp}
                  disabled={isRegistrandoPedido}
                  className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 text-base font-bold bg-[#25D366] hover:bg-[#1ebe5d] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100 text-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <IconWhatsApp className="size-6 flex-shrink-0" />
                  {isRegistrandoPedido ? 'Registrando pedido...' : 'Enviar pedido via WhatsApp'}
                </button>
                <p className="text-[11px] text-gray-400 text-center leading-relaxed">
                  Ao clicar, você será redirecionado ao WhatsApp com o resumo do pedido.
                </p>
              </>
            ) : (
              <div className="text-center text-xs text-gray-400 py-2">
                WhatsApp não configurado pela loja.
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
