# Backend Feirafy

API Laravel 12/PHP 8.3 do Feirafy. Implementa autenticação por guards separados, isolamento multi-tenant, perfis de moda/artesanato/autopeças/beleza, catálogo, estoque simples/peça única/variações, venda no balcão, pedidos e histórico, CRM, checkout, Pix, frete, links rastreáveis, funil e filas.

As regras de domínio, arquitetura e pendências vigentes estão centralizadas em [../CONTEXT.md](../CONTEXT.md) e [../PLANO_ACAO.md](../PLANO_ACAO.md). Contas fictícias ficam em [../ACESSOS_TESTE.md](../ACESSOS_TESTE.md).

## Uso pelo ambiente Docker

Os comandos devem ser executados a partir da raiz do repositório:

```bash
docker compose -f docker-compose.dev.yml exec -T --user www-data laravel php artisan migrate
docker compose -f docker-compose.dev.yml exec -T --user www-data laravel php artisan db:seed
./backend/run-tests.sh
```

O script de testes força SQLite em memória, cache/sessão em array e fila síncrona. Assim, a suíte não modifica o PostgreSQL local nem envia jobs ao Redis. A execução completa de 29/09/2026 teve 68 testes e 276 asserções; execute-a novamente antes de merge ou deploy.

As variáveis documentadas estão em `.env.example`. Segredos reais não devem ser versionados. Para pagamentos, consulte [INSTALACAO_MP.md](INSTALACAO_MP.md).
