/**
 * Exemplo de integração do Checkout Mercado Pago no Frontend
 * 
 * Este arquivo demonstra como implementar a funcionalidade de checkout
 * no frontend (React/Next.js) do SaaS de Roupas.
 */

import { useState } from 'react';

// ============================================
// 1. TYPES & INTERFACES
// ============================================

interface CheckoutResponse {
  data: {
    preference_id: string;
    checkout_url: string;
  };
  message: string;
  status: number;
}

interface Order {
  id: string;
  customer_name: string;
  customer_phone: string;
  total: string;
  status: string;
  created_at: string;
}

// ============================================
// 2. API SERVICE
// ============================================

class CheckoutService {
  private baseURL: string;
  private token: string;

  constructor(baseURL: string, token: string) {
    this.baseURL = baseURL;
    this.token = token;
  }

  /**
   * Cria um checkout no Mercado Pago para um pedido
   */
  async criarCheckout(orderId: string): Promise<CheckoutResponse> {
    const response = await fetch(
      `${this.baseURL}/api/painel/pedidos/${orderId}/checkout`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Erro ao criar checkout');
    }

    return response.json();
  }
}

// ============================================
// 3. BOTÃO DE CHECKOUT (Componente)
// ============================================

interface CheckoutButtonProps {
  orderId: string;
  onSuccess?: (checkoutUrl: string) => void;
  onError?: (error: Error) => void;
}

export function CheckoutButton({ orderId, onSuccess, onError }: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    try {
      setLoading(true);

      // Obter token do contexto/store/localStorage
      const token = localStorage.getItem('auth_token');
      if (!token) {
        throw new Error('Você precisa estar autenticado');
      }

      // Criar instância do service
      const service = new CheckoutService(
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
        token
      );

      // Criar checkout
      const response = await service.criarCheckout(orderId);

      // Redirecionar para o checkout
      if (onSuccess) {
        onSuccess(response.data.checkout_url);
      } else {
        window.location.href = response.data.checkout_url;
      }

    } catch (error) {
      console.error('Erro ao criar checkout:', error);
      if (onError) {
        onError(error as Error);
      } else {
        alert('Erro ao criar checkout. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleCheckout}
      disabled={loading}
      className="btn btn-primary"
    >
      {loading ? 'Gerando link...' : 'Gerar Link de Pagamento'}
    </button>
  );
}

// ============================================
// 4. PÁGINA DE PEDIDO COM CHECKOUT
// ============================================

export function PedidoDetailPage({ order }: { order: Order }) {
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheckoutSuccess = (url: string) => {
    setCheckoutUrl(url);
    setError(null);
  };

  const handleCheckoutError = (err: Error) => {
    setError(err.message);
    setCheckoutUrl(null);
  };

  const copyToClipboard = () => {
    if (checkoutUrl) {
      navigator.clipboard.writeText(checkoutUrl);
      alert('Link copiado!');
    }
  };

  return (
    <div className="pedido-detail">
      <h1>Pedido #{order.id}</h1>
      
      <div className="pedido-info">
        <p><strong>Cliente:</strong> {order.customer_name}</p>
        <p><strong>Telefone:</strong> {order.customer_phone}</p>
        <p><strong>Total:</strong> R$ {order.total}</p>
        <p><strong>Status:</strong> {order.status}</p>
      </div>

      <div className="checkout-section">
        <h2>Pagamento</h2>
        
        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {!checkoutUrl ? (
          <CheckoutButton
            orderId={order.id}
            onSuccess={handleCheckoutSuccess}
            onError={handleCheckoutError}
          />
        ) : (
          <div className="checkout-url-container">
            <p>Link de pagamento gerado com sucesso!</p>
            <div className="url-box">
              <input
                type="text"
                value={checkoutUrl}
                readOnly
                className="url-input"
              />
              <button onClick={copyToClipboard} className="btn-copy">
                Copiar
              </button>
            </div>
            <div className="actions">
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Abrir Checkout
              </a>
              <button
                onClick={() => {
                  // Enviar via WhatsApp (exemplo)
                  const message = encodeURIComponent(
                    `Olá ${order.customer_name}! Aqui está o link para pagamento do seu pedido: ${checkoutUrl}`
                  );
                  window.open(
                    `https://wa.me/${order.customer_phone.replace(/\D/g, '')}?text=${message}`,
                    '_blank'
                  );
                }}
                className="btn btn-whatsapp"
              >
                Enviar no WhatsApp
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// 5. PÁGINAS DE RETORNO DO MERCADO PAGO
// ============================================

/**
 * Página de sucesso: /pedido/[id]/sucesso
 */
export function CheckoutSuccessPage({ orderId }: { orderId: string }) {
  return (
    <div className="checkout-result success">
      <div className="icon">✓</div>
      <h1>Pagamento Aprovado!</h1>
      <p>Seu pagamento foi aprovado com sucesso.</p>
      <p>Pedido: <strong>#{orderId}</strong></p>
      <a href="/painel/pedidos" className="btn btn-primary">
        Ver Meus Pedidos
      </a>
    </div>
  );
}

/**
 * Página de erro: /pedido/[id]/erro
 */
export function CheckoutFailurePage({ orderId }: { orderId: string }) {
  return (
    <div className="checkout-result failure">
      <div className="icon">✗</div>
      <h1>Pagamento Recusado</h1>
      <p>Não foi possível processar seu pagamento.</p>
      <p>Pedido: <strong>#{orderId}</strong></p>
      <div className="actions">
        <a href={`/painel/pedidos/${orderId}`} className="btn btn-primary">
          Tentar Novamente
        </a>
        <a href="/painel/pedidos" className="btn btn-secondary">
          Ver Pedidos
        </a>
      </div>
    </div>
  );
}

/**
 * Página de pendente: /pedido/[id]/pendente
 */
export function CheckoutPendingPage({ orderId }: { orderId: string }) {
  return (
    <div className="checkout-result pending">
      <div className="icon">⏳</div>
      <h1>Pagamento Pendente</h1>
      <p>Seu pagamento está sendo processado.</p>
      <p>Você receberá uma notificação quando for confirmado.</p>
      <p>Pedido: <strong>#{orderId}</strong></p>
      <a href="/painel/pedidos" className="btn btn-primary">
        Ver Meus Pedidos
      </a>
    </div>
  );
}

// ============================================
// 6. HOOK PERSONALIZADO (opcional)
// ============================================

export function useCheckout() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);

  const criarCheckout = async (orderId: string) => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('auth_token');
      if (!token) throw new Error('Não autenticado');

      const service = new CheckoutService(
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
        token
      );

      const response = await service.criarCheckout(orderId);
      setCheckoutUrl(response.data.checkout_url);
      
      return response.data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setError(null);
    setCheckoutUrl(null);
    setLoading(false);
  };

  return {
    criarCheckout,
    loading,
    error,
    checkoutUrl,
    reset,
  };
}

// ============================================
// 7. EXEMPLO DE USO DO HOOK
// ============================================

export function PedidoPageWithHook({ order }: { order: Order }) {
  const { criarCheckout, loading, error, checkoutUrl } = useCheckout();

  const handleGenerateCheckout = async () => {
    try {
      await criarCheckout(order.id);
    } catch (err) {
      // Erro já está no state
    }
  };

  return (
    <div>
      <h1>Pedido #{order.id}</h1>
      
      {error && <div className="alert alert-error">{error}</div>}
      
      {!checkoutUrl ? (
        <button onClick={handleGenerateCheckout} disabled={loading}>
          {loading ? 'Gerando...' : 'Gerar Link de Pagamento'}
        </button>
      ) : (
        <div>
          <p>Link gerado:</p>
          <a href={checkoutUrl} target="_blank" rel="noopener noreferrer">
            Abrir Checkout
          </a>
        </div>
      )}
    </div>
  );
}

// ============================================
// 8. CSS SUGERIDO (Tailwind ou CSS modules)
// ============================================

export const styles = `
.checkout-result {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  text-align: center;
  padding: 2rem;
}

.checkout-result .icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.checkout-result.success .icon {
  color: #10b981;
}

.checkout-result.failure .icon {
  color: #ef4444;
}

.checkout-result.pending .icon {
  color: #f59e0b;
}

.url-box {
  display: flex;
  gap: 0.5rem;
  margin: 1rem 0;
}

.url-input {
  flex: 1;
  padding: 0.5rem;
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  font-size: 0.875rem;
}

.btn {
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background-color: #3b82f6;
  color: white;
  border: none;
}

.btn-primary:hover {
  background-color: #2563eb;
}

.btn-whatsapp {
  background-color: #25d366;
  color: white;
  border: none;
}

.btn-whatsapp:hover {
  background-color: #1faa52;
}
`;
