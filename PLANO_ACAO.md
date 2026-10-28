# Plano de ação — estado em 29/09/2026

## Diagnóstico

A implementação do MVP está ampla e já cobre quatro perfis de pequenos negócios, catálogo, grade, estoque, entrega, pedido, Pix, links e uma venda no balcão inicial. Isso ainda não equivale a produto validado nem a produção liberada: integrações externas, segurança operacional, restauração, idempotência de criação de pedido e testes E2E continuam pendentes.

## Entregue no código

### Produto e operação da loja

- [x] Perfis `fashion`, `crafts`, `auto_parts` e `beauty`, selecionáveis no cadastro e nas configurações.
- [x] Categoria, SKU, código de barras e atributos especializados por perfil.
- [x] Artesanato sob encomenda com prazo de produção; autopeça com aplicação por veículo/ano e referência.
- [x] Cosméticos e perfumes com marca, tipo, família olfativa, concentração, volume, público, tipo de pele e registro Anvisa.
- [x] Catálogo responsivo, busca/categorias, página de produto e carrinho persistente.
- [x] Cadastro rápido, múltiplas imagens, duplicação, publicação/despublicação e geração de conteúdo opcional.
- [x] Inventário `simple`, `unique` e `variants` por tamanho/cor.
- [x] Reserva transacional com locks, prevenção de venda concorrente da última unidade e reposição rápida.
- [x] Liberação idempotente de estoque em cancelamento elegível, Pix expirado ou falha na cobrança.
- [x] Pedidos com `pending_payment`, filtros, WhatsApp contextual e histórico de status/responsável.
- [x] CRM simples agregado por telefone.
- [x] Venda no balcão online com busca, carrinho, desconto, forma de pagamento e baixa no estoque compartilhado.

### Compra, pagamento e entrega

- [x] Pedido via WhatsApp com reserva de estoque.
- [x] Checkout Plus para visitante ou comprador autenticado.
- [x] Pix com QR Code, copia-e-cola, validade de 30 minutos, job de expiração e webhook.
- [x] Preferência hospedada do Mercado Pago e verificação HMAC dos webhooks.
- [x] Retirada, entrega local fixa, entrega a combinar e frete nacional opcional.
- [x] Validação de produtos/tenant e limites de pacote no frete, erros diferenciados e fallback para modalidades simples.
- [x] Recuperação de senha do comprador com notificação e páginas específicas por loja.

### Aquisição e métricas

- [x] Links curtos por origem/campanha, QR Code, cópia de legenda e preservação da origem no pedido.
- [x] Funil anônimo com sete eventos e deduplicação por UUID.
- [x] Dashboard de 30 dias por origem/produto, taxas de conversão e mais vistos/vendidos.
- [x] Coleta de analytics desacoplada do caminho crítico de pagamento.

### Arquitetura e segurança

- [x] Laravel 12, Next.js 16 e autenticação por cookies/guards separados para usuários e clientes.
- [x] Isolamento por tenant nos endpoints revisados e clientes globais por decisão de domínio.
- [x] Produção separada em API, worker, scheduler, frontend, proxy, PostgreSQL e Redis, com healthchecks.
- [x] CORS no Laravel, cookies seguros em produção, secrets por ambiente e seeders padrão bloqueados fora de local/testing.
- [x] Compose sem montagem conflitante de `.env`; deploy Coolify documentado.
- [x] Suíte isolada de PostgreSQL/Redis local por SQLite em memória.

## Evidência conhecida

- Em 29/09/2026, a suíte backend completa passou com 68 testes/276 asserções em SQLite em memória.
- O TypeScript passou com `tsc --noEmit`; o ESLint dos arquivos alterados passou sem erros.
- O build Next.js não pôde ser repetido porque o Turbopack foi impedido pelo ambiente de abrir uma porta interna; a evidência de build e smoke HTTP aprovados continua sendo a execução anterior de 28/09/2026.

## O que falta

### P0 — bloqueia produção

- [ ] Rotacionar credenciais de storage e qualquer segredo que tenha aparecido em histórico/cópias; verificar que não existem segredos reais versionados.
- [ ] Fazer uma transação completa no sandbox Mercado Pago para checkout e Pix, incluindo aprovação, rejeição, expiração e reenvio de webhook.
- [ ] Validar envio real de e-mail e o fluxo E2E de recuperação de senha de lojista e comprador.
- [ ] Implementar idempotência recebida do cliente antes de criar o pedido, evitando duplicação por clique/retry. O UUID atual protege a chamada ao Mercado Pago, mas nasce depois do pedido.
- [ ] Recalcular ou validar no servidor o preço do frete nacional durante o checkout; hoje `shipping_cost` da cotação volta pelo navegador e pode ser adulterado.
- [ ] Definir expiração/liberação de estoque para preferência hospedada abandonada e para pedido WhatsApp nunca processado; hoje ambos dependem de evento externo ou cancelamento manual.
- [ ] Proteger ou remover `/api/cliente/pedidos*`: hoje qualquer pessoa que conheça um telefone consegue consultar pedidos e pagamentos sem autenticação nem comprovação de posse, inclusive entre lojas.
- [ ] Revisar o cofre do ambiente: chaves únicas, `APP_DEBUG=false`, HTTPS, cookies, CORS, proxies confiáveis, SMTP, R2, Mercado Pago e Redis.
- [ ] Configurar backup automático de PostgreSQL/storage e comprovar uma restauração.
- [ ] Executar smoke test e plano de rollback no mesmo desenho de infraestrutura que será usado em produção.
- [ ] Fazer revisão final de autorização multi-tenant, sobretudo endpoints por ID e acesso da área pública/cliente.

### P1 — qualidade do lançamento

- [ ] Criar E2E para login, catálogo, carrinho inválido, variações, modalidades de entrega, Pix, pedido WhatsApp, equipe e admin.
- [ ] Integrar CI com PHPUnit, ESLint, TypeScript/build e checagem de migrations.
- [ ] Testar Melhor Envio, R2 e OpenAI com credenciais sandbox/restritas e cenários de timeout/indisponibilidade.
- [ ] Adicionar observabilidade e alertas para filas paradas, jobs falhos, e-mail, webhooks e divergências de pagamento/estoque.
- [ ] Resolver os 20 avisos atuais do ESLint, especialmente `<img>` sem otimização, variáveis não usadas, navegação por `window.location` e dependência de hook.
- [ ] Exibir aviso persistente e retorno ao catálogo quando o carrinho remover produto inativo/inexistente.
- [ ] Definir política de estorno; hoje o painel impede cancelamento direto depois de pago, mas não executa refund no Mercado Pago.
- [ ] Definir uma máquina de estados do pedido; hoje, salvo a restrição de cancelamento, qualquer status permitido pode substituir o anterior.
- [ ] Decidir e implementar verificação de e-mail para compradores, se ela for requisito do produto.
- [ ] Criar E2E específico para os quatro perfis e para o fluxo completo de venda no balcão.

### P2 — produto e manutenção

- [ ] Executar o piloto com 5–10 vendedores e registrar as evidências do [plano de validação](PLANO_VALIDACAO_PRODUTO.md).
- [ ] Validar limite Basic (hoje 50 produtos no código), preço do plano Plus/Pro e eventual plano Equipe/Growth.
- [ ] Medir tempos de publicação, conversão do funil, modalidades de entrega e operação de dez pedidos.
- [ ] Medir cobertura e ampliar testes de concorrência/autorização.
- [ ] Avaliar exportação de relatórios, recuperação de carrinho, domínio próprio, permissões granulares e novos gateways somente após evidência do piloto.
- [ ] Avaliar TikTok/Meta depois de validar demanda; links rastreáveis já cobrem a aquisição inicial.
- [ ] Validar em pilotos separados a aderência dos campos de moda, artesanato, autopeças e beleza antes de acrescentar um quinto segmento.
- [ ] Validar a necessidade de estoque por lote e validade para cosméticos/perfumes e, se confirmada, modelar lotes separados do cadastro do produto.
- [ ] Evoluir o balcão conforme evidência: abertura/fechamento de caixa, sangria/suprimento, troca/devolução, impressão e permissões por operador.
- [ ] Avaliar NFC-e/SAT, TEF, contingência e modo offline como projeto fiscal próprio; a entrega atual não é um PDV fiscal.

## Critério de liberação

Uma versão só deve ser candidata a produção quando todos os P0 tiverem evidência registrada, CI estiver verde, integrações externas tiverem teste sandbox, backup/restauração e rollback estiverem comprovados e não houver segredo real no repositório. Aprovação técnica não substitui a validação de negócio descrita em [PLANO_VALIDACAO_PRODUTO.md](PLANO_VALIDACAO_PRODUTO.md).
