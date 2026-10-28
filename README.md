# Feirafy

Plataforma SaaS multi-tenant para pequenos negócios de produtos físicos, com perfis para moda, artesanato, autopeças e cosméticos/perfumes, catálogo público, venda no balcão, pedidos, equipe, checkout Mercado Pago e frete.

## Estado atual

O MVP inclui os quatro perfis de negócio, metadados especializados de produto, estoque por variação, Pix, quatro modalidades de entrega, links rastreáveis, funil, CRM, histórico e venda presencial com estoque compartilhado. Em 29/09/2026, a suíte backend passou com **68 testes e 276 asserções**, e o TypeScript passou sem erros. O build/smoke completo mais recente continua sendo o de 28/09/2026.

Isso ainda não significa prontidão para produção. As validações externas e pendências estão registradas em [PLANO_ACAO.md](PLANO_ACAO.md) e [AUDITORIA_PRODUCAO.md](AUDITORIA_PRODUCAO.md).

## Stack

- Laravel 12, PHP 8.3 e Sanctum
- Next.js 16, React 19, TypeScript e Tailwind CSS 4
- PostgreSQL 16 e Redis 7
- Nginx e Docker Compose (também compatível com Podman via CLI Docker)
- Mercado Pago, Melhor Envio, Cloudflare R2 e OpenAI como integrações opcionais

## Execução local com Docker

Pré-requisitos: Docker/Compose ou Podman com compatibilidade para os comandos `docker` e `docker compose`.

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.dev.yml exec -T --user www-data laravel php artisan migrate --seed
```

Acessos:

- Frontend: http://localhost:3000
- API/Nginx: http://localhost:8000
- PostgreSQL: `localhost:5432`
- PHP-FPM: `localhost:9000`

As imagens de desenvolvimento recebem uma cópia do código durante o build. Depois de uma alteração, execute novamente:

```bash
docker compose -f docker-compose.dev.yml up -d --build laravel laravel-queue nextjs nginx
docker compose -f docker-compose.dev.yml restart nginx
```

O reinício do Nginx faz o proxy resolver novamente o endereço do PHP-FPM quando o contêiner Laravel é recriado.

## Acessos de teste

A relação completa e centralizada de URLs, contas locais e contas da prévia está em [ACESSOS_TESTE.md](ACESSOS_TESTE.md). Resumo local:

Todos são recriados de forma idempotente por `php artisan migrate --seed` ou pelo seeder `DevelopmentTenantSeeder`.

| Perfil | E-mail | Senha | Contexto |
|---|---|---|---|
| Super admin | `admin@feirafy.com.br` | `Admin@Senha123` | Administração da plataforma |
| Dono Basic | `dono@lojadopai.com` | `password` | Loja `lojadopai` |
| Colaborador Basic | `funcionario@lojadopai.com` | `password` | Loja `lojadopai` |
| Dono Plus | `dono@minhaloja.com` | `password` | Loja `minhaloja` |
| Colaborador Plus | `funcionario@minhaloja.com` | `password` | Loja `minhaloja` |
| Dono Artesanato | `dono@artesanato.local` | `password` | Loja `artesanato-demo` |
| Colaborador Artesanato | `equipe@artesanato.local` | `password` | Loja `artesanato-demo` |
| Dono Autopeças | `dono@autopecas.local` | `password` | Loja `autopecas-demo` |
| Colaborador Autopeças | `equipe@autopecas.local` | `password` | Loja `autopecas-demo` |
| Dono Cosméticos | `dono@cosmeticos.local` | `password` | Loja `cosmeticos-demo` |
| Colaborador Cosméticos | `equipe@cosmeticos.local` | `password` | Loja `cosmeticos-demo` |
| Cliente | `cliente@teste.com` | `password` | Área do cliente/checkout |
| Cliente | `maria@teste.com` | `password` | Área do cliente/checkout |

Lojas públicas: http://localhost:3000/lojadopai, http://localhost:3000/minhaloja, http://localhost:3000/artesanato-demo, http://localhost:3000/autopecas-demo e http://localhost:3000/cosmeticos-demo. A venda no balcão fica em http://localhost:3000/painel/pdv.

As credenciais acima existem somente para desenvolvimento. Os seeders recusam execução fora dos ambientes `local` e `testing`.

## Verificações

```bash
# Backend isolado em SQLite/memória, sem tocar no banco local
./backend/run-tests.sh

# Frontend
docker compose -f docker-compose.dev.yml exec -T nextjs node node_modules/eslint/bin/eslint.js .
docker compose -f docker-compose.dev.yml exec -T nextjs node node_modules/next/dist/bin/next build
```

## Documentação

- [CONTEXT.md](CONTEXT.md): arquitetura e regras de domínio
- [ACESSOS_TESTE.md](ACESSOS_TESTE.md): contas fictícias e URLs para testes locais e na prévia
- [PLANO_ACAO.md](PLANO_ACAO.md): resultado da revisão e próximos passos
- [PLANO_VALIDACAO_PRODUTO.md](PLANO_VALIDACAO_PRODUTO.md): backlog de produto, experimentos e critérios de validação
- [PILOTO_FEIRAFY.md](PILOTO_FEIRAFY.md): roteiro e fichas para executar o piloto acompanhado
- [AUDITORIA_PRODUCAO.md](AUDITORIA_PRODUCAO.md): auditoria de segurança original e atualização
- [IMPLEMENTACAO_FRETE.md](IMPLEMENTACAO_FRETE.md): integração de frete
- [backend/INSTALACAO_MP.md](backend/INSTALACAO_MP.md): configuração do Mercado Pago
- [CORREÇÕES_AMBIENTE.md](CORRE%C3%87%C3%95ES_AMBIENTE.md): histórico de correções do ambiente

## Produção

Não reutilize os arquivos `.env` locais. Preencha segredos por meio seguro, deixe `APP_DEBUG=false`, use HTTPS e valide os itens P0 do plano de ação antes do deploy. O compose de produção não monta um `.env` do host dentro do contêiner; as variáveis devem ser injetadas no processo de implantação.

Para implantação no Coolify, siga [DEPLOY_COOLIFY.md](DEPLOY_COOLIFY.md).
