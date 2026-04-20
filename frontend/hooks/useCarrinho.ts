'use client';

import { useCallback, useEffect, useState } from 'react';

export interface CarrinhoItem {
  product_id: string;
  product_name: string;
  product_price: number;
  product_slug: string;
  imagem?: string;
  size?: string;
  quantity: number;
}

// Função auxiliar para garantir que price seja sempre number
function parsePrice(value: any): number {
  const parsed = parseFloat(String(value));
  return isNaN(parsed) ? 0 : parsed;
}

function chaveStorage(lojaSlug: string): string {
  return `carrinho_${lojaSlug}`;
}

function lerCarrinho(lojaSlug: string): CarrinhoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(chaveStorage(lojaSlug));
    return raw ? (JSON.parse(raw) as CarrinhoItem[]) : [];
  } catch {
    return [];
  }
}

function salvarCarrinho(lojaSlug: string, items: CarrinhoItem[]): void {
  try {
    localStorage.setItem(chaveStorage(lojaSlug), JSON.stringify(items));
    // Disparar evento customizado para atualizar o CartFloat
    // Usar setTimeout para adiar até depois do ciclo de render atual
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.dispatchEvent(new Event('carrinhoAtualizado'));
      }, 0);
    }
  } catch {
    // silencia erros de localStorage (modo privado, storage cheio, etc.)
  }
}

export function useCarrinho(lojaSlug: string) {
  const [items, setItems] = useState<CarrinhoItem[]>([]);

  const carregarCarrinho = useCallback(() => {
    const carrinhoLido = lerCarrinho(lojaSlug);
    
    // Validar e limpar itens inválidos
    const carrinhoValido = carrinhoLido.filter((item) => {
      const temDadosBasicos = 
        item.product_id && 
        item.product_name && 
        item.product_slug &&
        typeof item.product_price === 'number' &&
        item.product_price > 0 &&
        item.quantity > 0;
      
      if (!temDadosBasicos) {
        console.warn('Item inválido removido do carrinho:', item);
        return false;
      }
      
      return true;
    });
    
    // Se removeu itens inválidos, salvar carrinho limpo
    if (carrinhoValido.length !== carrinhoLido.length) {
      salvarCarrinho(lojaSlug, carrinhoValido);
    }
    
    setItems(carrinhoValido);
  }, [lojaSlug]);

  useEffect(() => {
    carregarCarrinho();
  }, [carregarCarrinho]);

  // Ouvir evento de atualização do carrinho para sincronizar entre componentes
  useEffect(() => {
    const handleCarrinhoAtualizado = () => {
      carregarCarrinho();
    };

    window.addEventListener('carrinhoAtualizado', handleCarrinhoAtualizado);
    return () => window.removeEventListener('carrinhoAtualizado', handleCarrinhoAtualizado);
  }, [carregarCarrinho]);

  const adicionarItem = useCallback(
    (novoItem: CarrinhoItem) => {
      setItems((prev) => {
        const chave = (item: CarrinhoItem) =>
          `${item.product_id}__${item.size ?? ''}`;

        // Garantir que o preço seja sempre um número válido
        const itemComPrecoValido = {
          ...novoItem,
          product_price: parsePrice(novoItem.product_price),
        };

        const existente = prev.find((i) => chave(i) === chave(itemComPrecoValido));
        const atualizado = existente
          ? prev.map((i) =>
              chave(i) === chave(itemComPrecoValido)
                ? { ...i, quantity: i.quantity + itemComPrecoValido.quantity }
                : i,
            )
          : [...prev, itemComPrecoValido];

        salvarCarrinho(lojaSlug, atualizado);
        return atualizado;
      });
    },
    [lojaSlug],
  );

  const removerItem = useCallback(
    (productId: string, size?: string) => {
      setItems((prev) => {
        const atualizado = prev.filter(
          (i) => !(i.product_id === productId && i.size === size),
        );
        salvarCarrinho(lojaSlug, atualizado);
        return atualizado;
      });
    },
    [lojaSlug],
  );

  const limparCarrinho = useCallback(() => {
    salvarCarrinho(lojaSlug, []);
    setItems([]);
  }, [lojaSlug]);

  const totalItens = items.reduce((acc, i) => acc + i.quantity, 0);
  const totalValor = items.reduce((acc, i) => {
    const preco = parsePrice(i.product_price);
    return acc + (preco * i.quantity);
  }, 0);

  return { items, totalItens, totalValor, adicionarItem, removerItem, limparCarrinho };
}
