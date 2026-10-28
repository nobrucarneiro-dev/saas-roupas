# Frontend Feirafy

Aplicação Next.js 16/React 19 com App Router. Contém painel do lojista (`/painel`), cadastro de produto adaptado a moda/artesanato/autopeças/cosméticos, venda no balcão (`/painel/pdv`), CRM, administração, autenticação, lojas públicas, checkout visitante/Pix e links rastreáveis.

Consulte [../CONTEXT.md](../CONTEXT.md) para os fluxos e contratos vigentes, [../PLANO_ACAO.md](../PLANO_ACAO.md) para pendências e [../ACESSOS_TESTE.md](../ACESSOS_TESTE.md) para contas fictícias.

## Docker

Execute a partir da raiz:

```bash
docker compose -f docker-compose.dev.yml up -d --build nextjs
```

A aplicação fica em http://localhost:3000. Neste ambiente o código é copiado para a imagem, portanto alterações exigem novo build do serviço.

## Qualidade

```bash
docker compose -f docker-compose.dev.yml exec -T nextjs node node_modules/eslint/bin/eslint.js .
docker compose -f docker-compose.dev.yml exec -T nextjs node node_modules/next/dist/bin/next build
```

`NEXT_PUBLIC_API_URL` deve apontar para a API acessível pelo navegador, normalmente `http://localhost:8000` no desenvolvimento local.

Em 28/09/2026 o lint foi verificado com 0 erros e 20 avisos não bloqueantes. Os avisos estão listados como P1 no plano de ação e não devem ser confundidos com aprovação E2E dos fluxos.
