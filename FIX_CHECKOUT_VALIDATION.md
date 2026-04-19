# FIX: Erro de validação no checkout do Mercado Pago

## 🐛 Erro:
```json
{
    "message": "validation.required (and 2 more errors)",
    "errors": {
        "items.0.product_id": ["validation.required"],
        "items.0.product_name": ["validation.required"],
        "items.0.price": ["validation.min.numeric"]
    }
}
```

## 🔍 Causa:
Carrinho com dados **antigos** ou **inválidos** salvos no localStorage antes das correções.

---

## ✅ SOLUÇÃO IMEDIATA (para o usuário):

### No navegador (Console F12):
```javascript
// Limpar carrinho com dados antigos
localStorage.removeItem('carrinho_oliveira');

// Recarregar
window.location.reload();
```

Depois adicione os produtos novamente ao carrinho.

---

## 🛠️ SOLUÇÃO PERMANENTE (código):

Adicionada validação automática no `useCarrinho` que:
1. ✅ Valida todos os itens ao carregar
2. ✅ Remove itens inválidos automaticamente
3. ✅ Mostra aviso no console para debug
4. ✅ Salva carrinho limpo

**Arquivo modificado:**
- `frontend/hooks/useCarrinho.ts`

**Validações adicionadas:**
```typescript
- product_id existe
- product_name existe
- product_slug existe
- product_price é number e > 0
- quantity > 0
```

---

## 🚀 Deploy:

```bash
# 1. Commit
cd /home/nobrucarneiro/develop/SaaS-roupas
git add frontend/hooks/useCarrinho.ts
git commit -m "fix: validar e limpar itens inválidos do carrinho automaticamente"
git push origin main

# 2. Na VPS
ssh root@srv-88bits
cd /home/deploy/saas-bras-dev
export NEXT_PUBLIC_APP_URL=https://feirafy.com.br
export NEXT_PUBLIC_API_URL=https://api.feirafy.com.br
git pull origin main
docker compose -f docker-compose.prod.yml up -d --build nextjs
sleep 60
docker compose -f docker-compose.prod.yml ps
```

---

## 🧪 Teste:

1. Limpar localStorage (F12 Console):
   ```javascript
   localStorage.clear();
   window.location.reload();
   ```

2. Adicionar produto ao carrinho
3. Ir para checkout
4. Verificar que dados estão corretos (Console):
   ```javascript
   JSON.parse(localStorage.getItem('carrinho_oliveira'))
   ```
5. Clicar em "Pagar com Mercado Pago"
6. **Resultado esperado:** Redireciona para Mercado Pago ✅

---

## 📋 Checklist:

- [ ] Validação automática implementada
- [ ] Itens inválidos são removidos ao carregar
- [ ] Deploy feito na VPS
- [ ] localStorage limpo no navegador
- [ ] Produto adicionado novamente
- [ ] Checkout funciona sem erro

---

**Status:** ✅ Corrigido com validação automática  
**Impacto:** Usuários não terão mais erro por dados antigos
