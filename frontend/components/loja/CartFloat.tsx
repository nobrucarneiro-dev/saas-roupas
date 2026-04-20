'use client';

import { useState, useEffect } from 'react';
import { useCarrinho } from '@/hooks/useCarrinho';
import CartDrawer from './CartDrawer';
import type { Tenant } from '@/types';

// ─── Ícones ───────────────────────────────────────────────────────────────────

function IconCart({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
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

// ─── Props ────────────────────────────────────────────────────────────────────

interface CartFloatProps {
  lojaSlug: string;
  tenant: Tenant | null;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function CartFloat({ lojaSlug, tenant }: CartFloatProps) {
  const { totalItens } = useCarrinho(lojaSlug);
  const [drawerAberto, setDrawerAberto] = useState(false);
  const [itemsCount, setItemsCount] = useState(0);

  // Sincronizar com o hook
  useEffect(() => {
    setItemsCount(totalItens);
  }, [totalItens]);

  // Forçar atualização quando o carrinho mudar
  useEffect(() => {
    const handleCarrinhoChange = () => {
      // Ler do localStorage para forçar atualização
      if (typeof window !== 'undefined') {
        const chave = `carrinho_${lojaSlug}`;
        const raw = localStorage.getItem(chave);
        const items = raw ? JSON.parse(raw) : [];
        const total = items.reduce((acc: number, i: any) => acc + (i.quantity || 0), 0);
        setItemsCount(total);
      }
    };

    window.addEventListener('carrinhoAtualizado', handleCarrinhoChange);
    return () => window.removeEventListener('carrinhoAtualizado', handleCarrinhoChange);
  }, [lojaSlug]);

  if (itemsCount === 0) return null;

  return (
    <>
      {/* Botão flutuante */}
      <button
        onClick={() => setDrawerAberto(true)}
        aria-label={`Carrinho — ${itemsCount} ${itemsCount === 1 ? 'item' : 'itens'}`}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold text-sm px-4 py-3 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-200"
      >
        <span className="relative">
          <IconCart className="size-5" />
          <span className="absolute -top-2 -right-2 min-w-[1.1rem] h-[1.1rem] flex items-center justify-center bg-purple-600 text-white text-[10px] font-black rounded-full px-0.5 leading-none">
            {itemsCount > 99 ? '99+' : itemsCount}
          </span>
        </span>
        <span className="hidden sm:inline">Carrinho</span>
      </button>

      {/* Drawer lateral */}
      <CartDrawer
        lojaSlug={lojaSlug}
        tenant={tenant}
        isOpen={drawerAberto}
        onClose={() => setDrawerAberto(false)}
      />
    </>
  );
}
