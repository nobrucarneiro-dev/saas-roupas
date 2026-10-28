'use client';

import { useCallback, useEffect, useState } from 'react';

export interface CarrinhoItem {
  product_id: string;
  product_name: string;
  product_price: number;
  product_slug: string;
  imagem?: string;
  variant_id?: string;
  size?: string;
  color?: string;
  available_stock?: number;
  quantity: number;
}

// Função auxiliar para garantir que price seja sempre number
function parsePrice(value: unknown): number {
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
    queueMicrotask(carregarCarrinho);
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
          `${item.product_id}__${item.variant_id ?? ''}__${item.size ?? ''}__${item.color ?? ''}`;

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
    (productId: string, variantId?: string, size?: string, color?: string) => {
      setItems((prev) => {
        const atualizado = prev.filter(
          (i) => !(i.product_id === productId && i.variant_id === variantId && i.size === size && i.color === color),
        );
        salvarCarrinho(lojaSlug, atualizado);
        return atualizado;
      });
    },
    [lojaSlug],
  );

  const alterarQuantidade = useCallback(
    (productId: string, variantId: string | undefined, size: string | undefined, color: string | undefined, quantity: number) => {
      if (quantity < 1) return;

      setItems((prev) => {
        const atualizado = prev.map((item) =>
          item.product_id === productId && item.variant_id === variantId && item.size === size && item.color === color
            ? { ...item, quantity }
            : item,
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

  const removerProdutos = useCallback(
    (productIds: string[]) => {
      const ids = new Set(productIds);

      setItems((prev) => {
        const atualizado = prev.filter((item) => !ids.has(item.product_id));
        salvarCarrinho(lojaSlug, atualizado);
        return atualizado;
      });
    },
    [lojaSlug],
  );

  const totalItens = items.reduce((acc, i) => acc + i.quantity, 0);
  const totalValor = items.reduce((acc, i) => {
    const preco = parsePrice(i.product_price);
    return acc + (preco * i.quantity);
  }, 0);

  return {
    items,
    totalItens,
    totalValor,
    adicionarItem,
    alterarQuantidade,
    removerItem,
    removerProdutos,
    limparCarrinho,
  };
}
