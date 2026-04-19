# FIX: Carrinho sumindo ao tentar pagar

## 🐛 Problema:
Ao clicar em "Pagar com Mercado Pago", o carrinho era limpo **ANTES** de redirecionar para o pagamento. Se algo desse errado, o usuário perdia todos os produtos.

## 🔍 Causa:
Chamada de `limparCarrinho()` estava no lugar errado:
```typescript
// ANTES (errado):
limparCarrinho();  // ← Aqui limpa ANTES de redirecionar
window.location.href = preferencia.init_point;
```

## ✅ Solução:
Mover a limpeza do carrinho para as **páginas de retorno** do Mercado Pago:

### 1. Página `/checkout` (main):
- ❌ **NÃO** limpa o carrinho
- ✅ Apenas redireciona para o MP

### 2. Página `/checkout/sucesso`:
- ✅ Limpa o carrinho (pagamento aprovado)

### 3. Página `/checkout/pendente`:
- ✅ Limpa o carrinho (pedido criado, aguardando confirmação)

### 4. Página `/checkout/erro`:
- ❌ **NÃO** limpa o carrinho (usuário pode tentar novamente)

---

## 📁 Arquivos modificados:

- ✅ `frontend/app/[slug]/checkout/page.tsx` — removido `limparCarrinho()`
- ✅ `frontend/app/[slug]/checkout/sucesso/page.tsx` — adicionado `limparCarrinho()` no useEffect
- ✅ `frontend/app/[slug]/checkout/pendente/page.tsx` — adicionado `limparCarrinho()` no useEffect
- ✅ `frontend/app/[slug]/checkout/erro/page.tsx` — mantido sem limpar (usuário pode tentar de novo)

---

## 🎯 Comportamento correto:

| Cenário | Carrinho |
|---------|----------|
| Usuário clica "Pagar" | Mantém ✅ |
| MP aprova pagamento (sucesso) | Limpa ✅ |
| MP rejeita pagamento (erro) | Mantém ✅ (usuário pode tentar de novo) |
| Pagamento pendente | Limpa ✅ (pedido já foi criado) |
| Erro no checkout antes do MP | Mantém ✅ |

---

## 🚀 Deploy:

```bash
# Local
cd /home/nobrucarneiro/develop/SaaS-roupas
git add frontend/app/[slug]/checkout/
git commit -m "fix: limpar carrinho apenas após pagamento confirmado"
git push origin main

# VPS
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

1. Adicionar produtos ao carrinho
2. Ir para checkout
3. Clicar em "Pagar com Mercado Pago"
4. **Verificar:** Carrinho permanece durante o processo ✅
5. Se der erro: carrinho ainda está lá ✅
6. Se aprovar: carrinho é limpo na página de sucesso ✅

---

**Status:** ✅ Corrigido  
**Lógica:** Carrinho só é limpo após confirmação do MP
