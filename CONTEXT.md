# Contexto técnico e regras de negócio — Feirafy

> Estado consolidado em 29/09/2026 a partir do código, migrations, rotas e testes presentes no repositório. Pendências operacionais e de validação ficam em [PLANO_ACAO.md](PLANO_ACAO.md) e [PLANO_VALIDACAO_PRODUTO.md](PLANO_VALIDACAO_PRODUTO.md).

## Visão geral

A Feirafy é um SaaS multi-tenant para pequenos negócios de produtos físicos criarem uma vitrine pública, divulgarem produtos, receberem pedidos online e registrarem vendas presenciais com estoque unificado. A primeira versão atende quatro perfis: moda/revenda, artesanato, autopeças e cosméticos/perfumes. O sistema tem cinco contextos de uso:

- administração da plataforma (`super_admin`);
- painel da loja (`tenant_owner` e `tenant_member`);
- loja pública, catálogo, carrinho e checkout;
- venda no balcão online, dentro do painel;
- conta global do comprador (`customer`) nas lojas Plus.

## Arquitetura

### Componentes

| Componente | Tecnologia | Responsabilidade |
|---|---|---|
| Frontend | Next.js 16, React 19, TypeScript, App Router, Tailwind CSS 4 | autenticação, painel, administração, catálogo e checkout |
| API | Laravel 12, PHP 8.3, Sanctum | domínio, autorização, multi-tenancy, integrações e API REST |
| Banco | PostgreSQL 16 | dados transacionais com UUIDs nas entidades principais |
| Filas/cache | Redis 7 | filas de e-mail, pagamentos e tarefas assíncronas; cache da aplicação |
| Proxy | Nginx | entrada HTTP da API e encaminhamento ao PHP-FPM |
| Storage | Cloudflare R2 ou disco local | imagens de produtos convertidas para WebP |
| Integrações | Mercado Pago, Melhor Envio e OpenAI | pagamentos/assinaturas, frete nacional e conteúdo |

Em produção, `docker-compose.prod.yml` separa `laravel`, `laravel-queue`, `laravel-scheduler`, `nextjs`, `nginx`, `postgres` e `redis`. O contêiner da API executa migrations e cache de configuração antes do PHP-FPM; worker e scheduler só iniciam depois da saúde da API. PostgreSQL, Redis e storage têm volumes persistentes. Segredos são injetados pelo ambiente, sem bind mount de `.env`.

### Fronteiras de autenticação

- Lojistas e administradores usam o guard de sessão `web`, Sanctum e cookie httpOnly.
- Compradores usam o guard de sessão `customer`, separado do guard administrativo.
- A conta de comprador é global: o mesmo e-mail pode entrar em qualquer loja Plus. Pedidos e endereços continuam escopados por loja.
- Rotas do painel exigem `tenant_owner` ou `tenant_member`; configurações, equipe, assinatura, analytics, IA e moderação são exclusivas do owner.
- Rotas administrativas exigem `super_admin`.
- Login possui limite composto por IP e e-mail. Recuperação de senha de lojista e comprador usa token de 60 minutos; o link do comprador preserva o slug da loja.

### Isolamento multi-tenant

As entidades pertencentes a uma loja carregam `tenant_id`. Consultas do painel aplicam escopo do tenant autenticado e endpoints que recebem IDs também conferem o tenant. Clientes são globais por decisão de domínio; endereços, pedidos, produtos, eventos, reviews e links rastreáveis mantêm o vínculo com a loja.

## Regras de negócio vigentes

### Perfis de negócio

Cada tenant possui um `business_segment`:

| Perfil | Campos especializados de produto |
|---|---|
| `fashion` | gênero/público, material e modelagem |
| `crafts` | material, opções de personalização, produção sob encomenda e prazo em dias |
| `auto_parts` | marca, número da peça, montadora, modelo, ano inicial/final e lado/posição |
| `beauty` | marca, tipo, família olfativa, concentração, volume, público, tipo de pele e registro Anvisa |

Categoria, SKU e código de barras são comuns aos quatro perfis. SKU e código de barras, quando informados, são únicos dentro da loja. O perfil escolhido adapta cadastro, exibição, categorias do rodapé e textos da vitrine, sem criar bancos ou módulos separados. Cadastros antigos sem o campo continuam entrando como `fashion`.

O perfil `beauty` descreve o produto comercial, mas ainda não controla estoque por lote e validade. Esses dados não devem ser gravados como atributo único do produto porque lotes diferentes podem ter datas distintas.

### Planos e assinatura

- Cadastro cria owner, tenant e assinatura Basic em trial por 14 dias.
- Basic permite catálogo e pedidos pelo WhatsApp. O código limita a 50 produtos ativos.
- Plus habilita checkout Mercado Pago, login/área do comprador, reviews e geração de conteúdo por IA.
- Checkout exige assinatura Plus com status `active`; trial não satisfaz essa verificação específica.
- IA exige assinatura Plus e limita 100 gerações registradas por mês, com cache de 24 horas por produto/tipo/tom.
- Os limites e preços comerciais ainda precisam ser validados; não devem ser tratados como oferta definitiva.

### Produtos e estoque

Um produto pode usar três modelos de inventário:

| Tipo | Regra |
|---|---|
| `simple` | estoque agregado; tamanho opcional deve existir na lista do produto |
| `unique` | peça única, estoque máximo efetivo de uma unidade e quantidade de compra igual a 1 |
| `variants` | combinações de tamanho/cor em `product_variants`; cada combinação é única no produto |

Regras adicionais:

- produto inativo ou de outro tenant não pode entrar em pedido;
- reserva é feita dentro da mesma transação do pedido, com `lockForUpdate` em produtos e variações;
- estoque agregado do produto e estoque da variação são decrementados juntos;
- cancelamento de pedido `new` ou `pending_payment` devolve estoque uma única vez, marcado por `inventory_released_at`;
- falha ao criar cobrança também cancela o pedido e libera a reserva;
- duplicação copia dados e grade, mas cria o produto inativo e com estoque zero;
- reposição é transacional; peça única volta para 1 e variação exige `variant_id`;
- produto aceita até cinco URLs de imagem; uploads são convertidos para WebP com qualidade 85.

### Venda no balcão

- Owner e member podem acessar `/painel/pdv`, localizar itens ativos por nome, SKU ou código de barras e montar uma venda.
- A venda usa o mesmo `InventoryService` do e-commerce; portanto, catálogo online, WhatsApp e balcão compartilham estoque e locks transacionais.
- A operação permite cliente opcional, desconto e pagamento em dinheiro, Pix, débito, crédito ou outro.
- A venda nasce `paid`, com `sales_channel=pos`, `source=pos`, `paid_at` e histórico de status.
- O total é recalculado no servidor e desconto maior que o subtotal é recusado.
- Esta é uma frente de caixa online inicial, não um PDV fiscal: ainda não emite NFC-e/SAT, não integra TEF, não controla gaveta/turno de caixa e não opera offline.

### Pedidos

Status válidos: `new`, `pending_payment`, `paid`, `shipped`, `delivered` e `cancelled`.

- Pedido via WhatsApp nasce como `new` e já reserva estoque.
- Checkout hospedado do Mercado Pago nasce como `new`; Pix nasce como `pending_payment`.
- Receita do dashboard considera somente `paid`, `shipped` e `delivered`.
- Cancelamento manual sem estorno só é aceito para `new` e `pending_payment`.
- Mudanças feitas no painel registram status anterior, novo status, data e usuário responsável em `order_status_histories`.
- Itens guardam snapshots de nome, preço, tamanho e cor, além das referências ao produto/variação.
- A origem de aquisição, quando conhecida, é persistida no pedido.
- `sales_channel` diferencia `online`, `whatsapp` e `pos`; `payment_method`, desconto e data de pagamento preservam os dados da venda presencial.
- Fora a restrição de cancelamento, o backend ainda não aplica uma máquina de transições entre os status.

### Checkout e pagamentos

- Checkout Plus aceita comprador autenticado ou visitante; visitante informa nome, e-mail e telefone, sem criar senha.
- O servidor recarrega produtos, preços e estoque. Nas modalidades simples, também substitui o custo pelo valor configurado no tenant.
- Mercado Pago recebe o UUID do pedido como `external_reference` e `X-Idempotency-Key`.
- O fluxo `checkout` cria uma preferência e redireciona ao Mercado Pago.
- O fluxo `pix` cria pagamento direto, guarda QR Code, copia-e-cola, URL do comprovante e expiração de 30 minutos.
- Um job confirma o estado remoto do Pix expirado; se continuar pendente, cancela pagamento/pedido e libera estoque.
- Webhooks validados atualizam pagamento e pedido. Reprocessamento é idempotente quanto ao status final e à liberação de estoque.
- Ainda não existe chave de idempotência fornecida pelo cliente antes da criação do pedido; duplo clique/reenvio pode criar dois pedidos distintos.
- O custo de frete `national` ainda chega do navegador ao checkout sem uma nova cotação/assinatura no servidor; esta lacuna está classificada como P0.
- A preferência hospedada usa `expires=false`; abandono desse checkout e pedidos WhatsApp sem ação podem manter estoque reservado até cancelamento manual.

### Entrega

Cada loja pode habilitar simultaneamente:

- `pickup`: retirada no local, custo zero;
- `local`: entrega local com preço fixo definido pela loja;
- `arrange`: entrega a combinar pelo WhatsApp, custo inicial zero;
- `national`: frete nacional calculado pelo Melhor Envio.

O backend valida se a modalidade está habilitada e substitui o custo das modalidades simples pelo valor configurado no tenant. Para frete nacional, valida CEP, origem, produtos ativos e limites de peso/dimensões. Se o provedor falhar, retorna modalidades simples como fallback quando existirem. O cálculo retorna IDs de itens indisponíveis para o carrinho removê-los.

### Aquisição e analytics

- O lojista cria links curtos por loja/produto, origem e campanha; abrir `/l/{code}` registra clique e redireciona com `src`.
- A origem é preservada no navegador e enviada ao pedido/checkout.
- O funil registra `store_view`, `product_view`, `add_to_cart`, `checkout_start`, `payment_created`, `payment_approved` e `whatsapp_click`.
- Eventos do navegador têm UUID próprio, são validados e gravados em fila com `firstOrCreate` para deduplicação.
- O dashboard agrega 30 dias por evento, origem e produto, mostra conversões visita→carrinho e checkout→pagamento e destaca mais vistos/vendidos.
- A indisponibilidade do analytics não deve impedir a confirmação do pagamento.

### Clientes, equipe e avaliações

- O CRM do painel agrega pedidos por telefone e mostra nome, quantidade de pedidos, gasto em pedidos pagos e última compra.
- Comprador Plus pode manter endereços e consultar apenas pedidos associados à sua conta e à loja do slug.
- Recuperação de senha do comprador possui telas por loja e notificação enfileirada.
- Reviews exigem comprador autenticado e loja Plus; ficam sujeitos à moderação do owner.
- Convites de equipe expiram em 48 horas. Member gerencia produtos/pedidos/clientes; somente owner gerencia loja, equipe, assinatura, analytics, reviews e IA.

## Dados principais

| Tabela | Papel atual |
|---|---|
| `tenants` | loja, perfil de negócio, plano e configurações das quatro modalidades de entrega |
| `users` | super admin, owners e members |
| `customers` | identidade global do comprador |
| `products` / `product_variants` | catálogo, SKU/código de barras, atributos por perfil e inventário simples, único ou por grade |
| `orders` / `order_items` | pedido, canal de venda, pagamento, desconto, entrega, origem, snapshots e controle de estoque |
| `order_status_histories` | auditoria de alterações manuais de status |
| `payments` | preferência/pagamento MP, estado, dados Pix e expiração |
| `addresses` | endereços do comprador vinculados ao tenant |
| `reviews` | avaliações gerais ou de produto |
| `subscriptions` | plano, status, validade e referência do Mercado Pago |
| `invitations` | convites de usuários da loja |
| `tracked_links` | links curtos, origem/campanha e cliques |
| `funnel_events` | funil anônimo por tenant, origem, produto, visitante e pedido |
| `ai_content_generations` | consumo e resultado das gerações de conteúdo |

## Superfícies da API

Principais grupos definidos em `backend/routes/api.php`:

- `/api/auth/*`: cadastro, login, logout, usuário atual, verificação, convites e senha de lojista;
- `/api/painel/*`: loja, produtos, duplicação/reposição, imagens, PDV, links, pedidos, clientes, equipe, analytics, assinatura, IA e reviews;
- `/api/admin/*`: tenants, usuários, convites, métricas e revogação de sessões;
- `/api/{slug}/*`: loja, catálogo, pedido WhatsApp, eventos, frete, CEP, reviews, auth/área do comprador e checkout;
- `/api/links/{code}`: resolução de link rastreável;
- `/api/webhook/mercadopago*`: pagamentos e assinaturas.

## Páginas principais

- `/login`, `/cadastro`, `/convite`, `/esqueci-senha`, `/resetar-senha`;
- `/painel`, `/painel/produtos`, `/painel/pdv`, `/painel/pedidos`, `/painel/clientes`, `/painel/equipe`, `/painel/loja`, `/painel/assinatura`;
- `/admin` e `/admin/tenants`;
- `/{slug}`, `/{slug}/produtos`, `/{slug}/produtos/{produtoSlug}`, `/{slug}/checkout`;
- `/{slug}/entrar`, `/{slug}/esqueci-senha`, `/{slug}/resetar-senha`;
- `/cliente/pedidos` e `/cliente/pedidos/{id}` para consulta simplificada por telefone; o fluxo atual não autentica nem comprova posse do número e está classificado como P0 de privacidade;
- `/l/{code}` para links compartilháveis rastreados.

## Segurança e operação

- CORS é controlado pelo Laravel; Nginx não reflete origens arbitrárias.
- Webhooks de pagamento e assinatura usam segredo/HMAC.
- Produção força `APP_DEBUG=false`, cookie seguro/httpOnly e Redis com senha.
- Seeders locais com senhas padrão recusam execução fora de `local` e `testing`. A prévia usa `PreviewAccessSeeder`, que exige senha temporária e valida o hostname `feirafy-preview` antes de criar somente tenants, assinaturas e usuários fictícios.
- O worker consome `emails,payments,default`; o scheduler executa a cada minuto.
- Configuração e deploy estão em [.env.production.example](.env.production.example) e [DEPLOY_COOLIFY.md](DEPLOY_COOLIFY.md).
- Credenciais fictícias ficam centralizadas em [ACESSOS_TESTE.md](ACESSOS_TESTE.md); segredos de integrações não devem ser documentados.

## Estado de verificação

- Em 29/09/2026, a suíte backend completa passou com 68 testes e 276 asserções em SQLite em memória.
- Os contratos TypeScript passaram com `tsc --noEmit`.
- O ESLint dos arquivos alterados passou sem erros; permanecem avisos não bloqueantes já mapeados.
- Em 30/09/2026, as imagens Laravel, worker, scheduler, Nginx e Next.js foram reconstruídas no servidor ARM do Coolify e implantadas na prévia. Todos os serviços ficaram ativos; API, páginas dos quatro perfis e PDV passaram no smoke HTTP, e os oito acessos de dono/equipe autenticaram com HTTP 200.
- A migration `2026_09_29_000001_add_business_profiles_and_pos` consta como executada no lote 3 da prévia.

## O que falta

O resumo técnico priorizado está em [PLANO_ACAO.md](PLANO_ACAO.md). Em termos de produto, nenhuma entrega em “Em validação” deve ser considerada aprovada antes de uso com vendedores/compradores reais e registro de evidência em [PLANO_VALIDACAO_PRODUTO.md](PLANO_VALIDACAO_PRODUTO.md).
