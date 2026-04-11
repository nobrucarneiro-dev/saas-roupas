# Guia Rápido de Instalação - Mercado Pago

## 1. Instalar Dependências

```bash
cd backend
composer install
```

## 2. Configurar Variáveis de Ambiente

Edite o arquivo `.env` e adicione/atualize:

```env
# URL do Frontend
FRONTEND_URL=http://localhost:3001

# Credenciais do Mercado Pago (TEST para desenvolvimento)
MP_ACCESS_TOKEN=TEST-seu-access-token-aqui
MP_PUBLIC_KEY=TEST-sua-public-key-aqui
```

### Como obter as credenciais de teste:

1. Acesse: https://www.mercadopago.com.br/developers
2. Faça login na sua conta Mercado Pago
3. Vá em "Suas integrações" > "Criar aplicação"
4. Após criar, vá em "Credenciais de teste"
5. Copie o **Access Token** e **Public Key**

⚠️ **Importante:** Use as credenciais de **teste** para desenvolvimento!

## 3. Testar a Integração

### Opção A: Script Automático

```bash
chmod +x TESTE_CHECKOUT.sh
./TESTE_CHECKOUT.sh
```

### Opção B: Teste Manual com cURL

```bash
# 1. Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"seu@email.com","password":"suasenha"}'

# Copie o token retornado

# 2. Criar checkout (substitua {TOKEN} e {ORDER_ID})
curl -X POST http://localhost:8000/api/painel/pedidos/{ORDER_ID}/checkout \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json"
```

## 4. Verificar Funcionamento

Se tudo estiver correto, você receberá uma resposta como:

```json
{
  "data": {
    "preference_id": "123456789-abc-def",
    "checkout_url": "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=..."
  },
  "message": "Checkout criado com sucesso.",
  "status": 200
}
```

## 5. Testar o Pagamento

1. Copie a `checkout_url` da resposta
2. Abra no navegador
3. Use os [cartões de teste do Mercado Pago](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/test-cards)

### Cartões de Teste Comuns:

| Cartão | Número | CVV | Resultado |
|--------|--------|-----|-----------|
| Mastercard | 5031 4332 1540 6351 | 123 | Aprovado |
| Visa | 4509 9535 6623 3704 | 123 | Aprovado |
| Amex | 3711 803032 57522 | 1234 | Rejeitado |

**Validade:** Qualquer data futura
**Nome:** Qualquer nome (ex: APRO para aprovado)

## 6. Troubleshooting

### Erro 403 - Plano não é Plus

Verifique a assinatura do tenant:

```bash
curl -X GET http://localhost:8000/api/painel/assinatura \
  -H "Authorization: Bearer {TOKEN}"
```

Se o plano não for "plus", você precisa atualizar na base de dados.

### Erro 500 - Erro ao criar checkout

Verifique:
- [ ] As credenciais do MP estão corretas no `.env`
- [ ] O pedido existe e tem itens associados
- [ ] Os logs do Laravel: `tail -f storage/logs/laravel.log`

### Credenciais inválidas

Se aparecer erro de autenticação do MP:
- Verifique se está usando credenciais de **teste**
- Confirme que o Access Token está correto
- Tente gerar novas credenciais no painel do MP

## 7. Próximas Etapas

Após validar o checkout:

1. **Implementar webhook (T4.2)** para processar notificações
2. **Frontend:** Criar interface para gerar links de pagamento
3. **Produção:** Trocar credenciais de teste por produção

## 8. Recursos Úteis

- [Documentação SDK PHP](https://www.mercadopago.com.br/developers/pt/docs/sdks-library/server-side/php)
- [Testar integração](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/integration-test)
- [Cartões de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/test-cards)
- [Documentação completa](../INTEGRACAO_MERCADOPAGO.md)
