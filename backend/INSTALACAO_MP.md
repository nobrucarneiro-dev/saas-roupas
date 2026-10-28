# Mercado Pago — configuração e teste

## Desenvolvimento local

O provedor padrão do `.env.example` é `mock`, permitindo testar o fluxo local sem criar cobranças reais:

```env
PAYMENT_PROVIDER=mock
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
```

Use a loja Plus `http://localhost:3000/minhaloja` e os usuários fictícios descritos no [README principal](../README.md).

## Sandbox do Mercado Pago

Para testar a integração externa, configure somente credenciais de teste e nunca as versione:

```env
PAYMENT_PROVIDER=mercadopago
MP_ACCESS_TOKEN=TEST-...
MP_PUBLIC_KEY=TEST-...
MP_WEBHOOK_SECRET=...
APP_URL=https://url-publica-da-api.example
```

O Mercado Pago precisa alcançar a API por HTTPS. Configure os callbacks para:

- Pagamentos: `POST /api/webhook/mercadopago`
- Assinaturas: `POST /api/webhook/mercadopago/subscription`

Os endpoints validam `x-signature` com `MP_WEBHOOK_SECRET`; uma chamada manual sem assinatura válida não simula um webhook aceito. Para desenvolvimento, exponha a API com um túnel HTTPS e cadastre a URL no painel da integração.

## Verificação automatizada

```bash
./backend/run-tests.sh --filter WebhookTest
./backend/run-tests.sh --filter SubscriptionTest
```

Esses testes usam doubles do provedor e não acessam o Mercado Pago. O teste final em sandbox deve comprovar criação do checkout, retorno do comprador, recebimento do webhook, idempotência e mudança do status do pedido/assinatura.

## Diagnóstico

```bash
docker compose -f docker-compose.dev.yml logs -f laravel laravel-queue
docker compose -f docker-compose.dev.yml exec -T laravel php artisan queue:failed
```

Confirme também que `APP_URL` é a URL pública da API, o worker escuta a fila `payments` e o segredo do webhook pertence à mesma aplicação das credenciais usadas.
