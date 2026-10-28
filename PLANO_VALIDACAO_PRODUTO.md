# Plano de validação de produto — Feirafy

**Criado em:** 05/09/2026  
**Objetivo:** validar se a Feirafy reduz o trabalho de pequenos vendedores de produtos físicos, começando por moda, artesanato, autopeças e cosméticos/perfumes, e aumenta a conversão de audiência em vendas online ou presenciais registradas.

Este documento complementa o [plano técnico](PLANO_ACAO.md). Uma tarefa só deve ser considerada concluída quando sua implementação e sua validação estiverem registradas.

## Proposta a validar

> A Feirafy transforma publicações no Instagram, TikTok e WhatsApp em uma vitrine organizada, com estoque, pedido e pagamento, sem exigir conhecimento de e-commerce.

Público inicial: vendedores independentes de roupas, artesãos, pequenas lojas de autopeças e revendedores de cosméticos/perfumes que divulgam produtos pelas redes sociais, fecham pedidos manualmente pelo WhatsApp ou vendem no balcão sem estoque unificado.

## Indicadores principais

| Indicador | Meta inicial |
|---|---:|
| Tempo para criar conta e publicar o primeiro produto | até 10 minutos |
| Tempo para publicar os produtos seguintes | até 60 segundos |
| Vendedores que compartilham ao menos um link | 60% ou mais |
| Conversão de visita em início de pedido | medir baseline; depois melhorar 20% |
| Conversão de checkout iniciado em pagamento | 50% ou mais no piloto |
| Vendedores ativos após quatro semanas | 40% ou mais |
| Entrevistados dispostos a pagar | pelo menos 5 de 15 |
| Divergências de estoque entre balcão e online | zero no piloto |

## Como atualizar uma tarefa

Use um dos estados: `Não iniciada`, `Em execução`, `Em validação`, `Aprovada`, `Reprovada`, `Descartada` ou `Bloqueada`.

Ao concluir, preencha:

- responsável;
- data;
- evidências (vídeo, métricas, entrevistas ou teste automatizado);
- resultado observado;
- decisão: manter, ajustar ou remover.

---

## Fase 0 — validar o problema antes de ampliar o produto

### VAL-001 — entrevistar vendedores reais

**Prioridade:** P0

**Estado:** Descartada  
**Hipótese:** vendedores de moda perdem tempo e vendas organizando produtos, tamanhos, pagamentos e pedidos pelo WhatsApp.

**Execução:**

- [ ] Selecionar 15 vendedores que usem Instagram, TikTok ou WhatsApp.
- [ ] Incluir vendedores com diferentes volumes de pedidos.
- [ ] Observar como recebem e controlam um pedido atualmente.
- [ ] Registrar ferramentas, tempo gasto, erros e custos atuais.
- [ ] Evitar apresentar a solução antes de entender o processo existente.

**Critério de aprovação:** pelo menos 10 de 15 relatarem problemas recorrentes que a Feirafy consegue resolver.

**Decisão:** etapa separada descartada em 05/09/2026. As perguntas e observações sobre o processo atual serão incorporadas ao piloto VAL-002.

### VAL-002 — piloto acompanhado

**Prioridade:** P0

**Estado:** Em execução  
**Dependência:** nenhuma — esta passa a ser a primeira atividade de validação.

**Execução:**

- [ ] Recrutar entre 5 e 10 vendedores, incluindo ao menos um de cada um dos quatro perfis.
- [ ] Cadastrar os primeiros produtos junto com cada vendedor.
- [ ] Acompanhar pelo menos uma semana de divulgação e pedidos.
- [ ] Registrar, durante o uso, como cada participante trabalhava antes da Feirafy.
- [ ] Perguntar quais tarefas ainda são resolvidas manualmente e quanto tempo consomem.
- [ ] Registrar toda situação resolvida fora da plataforma.
- [ ] Medir tempo para publicar, visitas, pedidos e pagamentos.
- [x] Criar roteiro, fichas de acompanhamento e critérios operacionais em [PILOTO_FEIRAFY.md](PILOTO_FEIRAFY.md).

**Critério de aprovação:** pelo menos 5 vendedores publicarem links e receberem pedidos reais ou demonstrarem uso recorrente durante o piloto.

**Evidências/resultado:** material operacional preparado em 05/09/2026; recrutamento e execução com vendedores reais ainda pendentes.

### VAL-004 — aderência dos quatro perfis

**Prioridade:** P0

**Estado:** Em validação

**Implementação:** seleção de perfil no cadastro/configurações; campos de moda, artesanato, autopeças e cosméticos/perfumes; categoria, SKU e código de barras comuns; vitrines e dados de demonstração adaptados.

**Validação:** cada participante deve cadastrar ao menos cinco produtos reais e apontar campos ausentes, desnecessários ou ambíguos. Para artesanato, validar personalização e prazo de produção; para autopeças, referência e aplicação por veículo/ano; para moda, grade e peça única; para beleza, marca, fragrância, volume, indicação de pele/público e registro Anvisa quando aplicável.

**Critério de aprovação:** pelo menos 80% dos produtos do piloto serem descritos sem campo livre externo ou planilha auxiliar. Não adicionar um quinto segmento antes desta evidência.

### VAL-003 — baseline do funil

**Prioridade:** P0

**Estado:** Em validação

**Eventos mínimos:**

- [x] `store_view`
- [x] `product_view`
- [x] `add_to_cart`
- [x] `checkout_start`
- [x] `payment_created`
- [x] `payment_approved`
- [x] `whatsapp_click`
- [x] Expor totais por loja, origem e produto no relatório autenticado.
- [ ] Conferir os totais contra ações conhecidas no ensaio interno.
- [ ] Validar a coleta com tráfego do piloto.

**Critério de aprovação:** painel ou relatório consegue separar o funil por loja, produto e origem sem armazenar dados pessoais desnecessários.

**Evidências/resultado:** armazenamento anônimo, coleta idempotente em fila e relatório de 30 dias implementados em 05/09/2026. A aprovação aguarda conferência prática dos eventos.

---

## Fase 1 — reduzir atrito para o comprador

### PROD-001 — checkout como visitante

**Prioridade:** P0  
**Estado:** Em validação
**Hipótese:** exigir cadastro antes da compra reduz conversão de visitantes vindos das redes sociais.

**Implementação:**

- [x] Permitir compra informando apenas contato e dados necessários à entrega.
- [ ] Tornar criação de conta opcional após a confirmação do pedido.
- [x] Preservar o carrinho ao não exigir login no checkout.
- [ ] Garantir idempotência para impedir pedidos duplicados.
- [x] Cobrir fluxo visitante com teste de API.
- [ ] Cobrir o fluxo completo com teste E2E.

**Critérios de aceite:**

- comprador conclui pedido sem senha;
- pedido fica associado à loja correta;
- estoque e pagamento permanecem consistentes;
- usuário autenticado continua podendo comprar normalmente.

**Validação:** comparar abandono e conversão do checkout atual contra o checkout visitante por pelo menos 100 inícios de checkout, quando houver tráfego suficiente.

**Evidências/resultado:** rota pública, campos de contato no checkout e pedido sem `customer_id` implementados em 05/09/2026; teste automatizado de preferência visitante aprovado. Ainda falta validar E2E e conversão com tráfego.

### PROD-002 — Pix como opção principal

**Prioridade:** P0  
**Estado:** Em validação
**Dependência:** PROD-001

**Implementação:**

- [x] Exibir Pix antes das demais formas de pagamento.
- [x] Mostrar QR Code e código copia e cola.
- [x] Atualizar pedido automaticamente após webhook aprovado.
- [x] Expirar cobranças e liberar estoque reservado.
- [x] Permitir compartilhar instruções do pagamento pelo WhatsApp.

**Critérios de aceite:** pagamento sandbox atualiza o pedido uma única vez, inclusive quando o webhook for reenviado.

**Validação:** medir percentual de compradores que geram e concluem o Pix e o tempo médio até aprovação.

**Evidências/resultado:** criação de Pix, QR Code, reserva, expiração e liberação idempotente cobertas por testes automatizados em 27/09/2026. Ainda falta uma transação completa no sandbox do Mercado Pago e medição no piloto.

### PROD-003 — recuperação segura do carrinho

**Prioridade:** P0  
**Estado:** Em validação

**Já implementado:** o cálculo de frete identifica produtos removidos/inativos, limpa itens obsoletos e evita que novos seeders alterem IDs de produtos existentes.

**Pendente:**

- [ ] Exibir aviso persistente quando um item for removido.
- [ ] Oferecer retorno direto ao produto ou catálogo.
- [ ] Revalidar preço, estoque e variações antes do pagamento.
- [ ] Adicionar teste E2E com produto desativado durante a compra.

**Critério de aprovação:** nenhum carrinho inválido termina em erro genérico ou cobrança com preço/estoque antigo.

---

## Fase 2 — publicação rápida pelo vendedor

### PROD-004 — primeiro produto em até 10 minutos

**Prioridade:** P0  
**Estado:** Em validação

**Implementação:**

- [x] Criar onboarding curto, orientado para celular.
- [x] Solicitar somente dados essenciais da conta/loja antes do primeiro produto.
- [x] Permitir foto diretamente da câmera.
- [x] Mostrar progresso e link pronto para compartilhar.
- [x] Adiar configurações de frete e integrações avançadas.

**Validação:** observar 10 vendedores sem ajudar na navegação. Aprovar se 8 conseguirem publicar em até 10 minutos.

**Evidências/resultado:** fluxo técnico reduzido a cadastro e primeiro produto, com captura por câmera e compartilhamento ao concluir. Cronometragem com vendedores ainda pendente.

### PROD-005 — cadastro recorrente em até 60 segundos

**Prioridade:** P0  
**Estado:** Em validação

**Implementação:**

- [x] Adicionar ação “Duplicar produto”.
- [x] Reaproveitar tamanhos e demais dados por meio da duplicação.
- [x] Permitir múltiplas fotos com compressão automática.
- [x] Gerar descrição opcionalmente, sem bloquear publicação.
- [x] Disponibilizar publicar/despublicar em um toque.

**Validação:** vendedor cadastra cinco produtos consecutivos; mediana a partir do segundo produto deve ser menor ou igual a 60 segundos.

**Evidências/resultado:** duplicação segura sem copiar estoque, upload e publicação implementados. Cronometragem de cinco produtos ainda pendente.

### PROD-006 — variações adequadas para moda

**Prioridade:** P0  
**Estado:** Em validação

**Implementação:**

- [x] Modelar estoque por combinação de tamanho e cor.
- [x] Permitir produto de peça única.
- [x] Exibir “última peça” e “esgotado”.
- [x] Impedir duas vendas da mesma unidade.
- [x] Criar reposição rápida de estoque.

**Critérios de aceite:** reserva e baixa devem ocorrer de forma atômica no backend, com testes de concorrência.

**Validação:** piloto com pelo menos três vendedores que trabalhem com grade e dois que vendam peças únicas.

**Evidências/resultado:** reserva transacional, estoque por variação e peça única cobertos por testes automatizados, inclusive duas tentativas sobre a última unidade. Validação com vendedores ainda pendente.

### PROD-011 — venda no balcão com estoque compartilhado

**Prioridade:** P0

**Estado:** Em validação

**Implementação:**

- [x] Buscar produto por nome, SKU ou código de barras.
- [x] Montar venda com produto simples ou variação.
- [x] Registrar desconto, cliente opcional e forma de pagamento.
- [x] Criar pedido pago com canal `pos` e histórico.
- [x] Dar baixa transacional no mesmo estoque da loja online.
- [ ] Criar teste E2E da tela do balcão.
- [ ] Validar troca, devolução e correção de venda no piloto.

**Critério de aprovação:** três lojistas registrarem pelo menos dez vendas presenciais cada sem divergência de estoque ou necessidade de planilha paralela.

**Limite atual:** não há emissão fiscal, TEF, abertura/fechamento de caixa ou modo offline. A necessidade dessas funções deve ser medida antes de transformar esta frente de caixa em um PDV fiscal.

---

## Fase 3 — entrega adequada a diferentes operações

### PROD-007 — modalidades simples de entrega

**Prioridade:** P0  
**Estado:** Em validação

**Implementação:**

- [x] Retirada no local.
- [x] Entrega local com preço fixo.
- [x] Entrega a combinar pelo WhatsApp.
- [x] Frete nacional calculado como configuração opcional.
- [x] Permitir habilitar mais de uma modalidade por loja.

**Critério de aceite:** vendedor consegue começar a vender sem informar peso e dimensões.

**Validação:** verificar quais modalidades são utilizadas nos primeiros 30 pedidos do piloto.

**Evidências/resultado:** configuração por loja, seleção no checkout e validação do valor no servidor cobertas por testes. Uso nos primeiros 30 pedidos ainda pendente.

### PROD-008 — robustez do cálculo de frete

**Prioridade:** P1  
**Estado:** Em validação

- [x] Validar se os produtos pertencem à loja e estão ativos.
- [x] Retornar IDs indisponíveis para correção do carrinho.
- [x] Validar limites de peso e dimensões antes da integração externa.
- [x] Diferenciar “CEP sem cobertura”, “serviço indisponível” e erro interno.
- [x] Criar fallback configurável quando o Melhor Envio estiver indisponível.
- [x] Adicionar testes para sucesso, indisponibilidade e timeout.

**Evidências/resultado:** limites de pacote, códigos de erro e fallback cobertos pela suíte automatizada (64 testes/251 asserções). API e páginas da prévia responderam com HTTP 200 em 28/09/2026; monitoramento da integração externa e piloto ainda pendentes.

---

## Fase 4 — transformar audiência em vendas mensuráveis

### PROD-009 — links rastreáveis

**Prioridade:** P1  
**Estado:** Em validação

**Implementação:**

- [x] Criar link compartilhável por produto.
- [x] Aceitar origem como `instagram`, `tiktok`, `whatsapp` ou campanha.
- [x] Gerar link curto e QR Code.
- [x] Disponibilizar botão para copiar link e legenda.
- [x] Preservar a origem até a confirmação do pedido.

**Critério de aceite:** cada pedido mostra sua origem quando conhecida.

**Validação:** pelo menos 70% dos links compartilhados no piloto devem usar origem identificável.

**Evidências/resultado:** criação de link com campanha Instagram, página curta e destino com origem preservada testados na prévia em 28/09/2026. Medição do uso por vendedores ainda pendente.

### PROD-010 — painel de conversão simples

**Prioridade:** P1  
**Estado:** Em validação
**Dependências:** VAL-003 e PROD-009

**Implementação:**

- [x] Mostrar visitas, interesses, carrinhos, pedidos e pagamentos.
- [x] Separar resultados por Instagram, TikTok e WhatsApp.
- [x] Destacar produtos mais vistos e mais vendidos.
- [x] Explicar indicadores em linguagem não técnica.

**Validação:** cinco vendedores devem interpretar corretamente os resultados sem treinamento.

**Evidências/resultado:** métricas de funil e produtos destacados estão implementados e compilados para produção. Interpretação por vendedores ainda pendente.

### PROD-011 — central de pedidos e WhatsApp

**Prioridade:** P1  
**Estado:** Em validação

- [x] Criar filtros “novo”, “aguardando pagamento”, “pago”, “enviado” e “concluído”.
- [x] Abrir conversa do comprador com mensagem contextual preenchida.
- [x] Gerar mensagens de confirmação e acompanhamento.
- [x] Registrar mudanças de status e responsável pelo atendimento.
- [x] Evitar mensagens automáticas sem consentimento aplicável.

**Validação:** comparar o tempo necessário para processar dez pedidos com o processo anterior do vendedor.

**Evidências/resultado:** pedido de demonstração na prévia registrou campanha, variação e histórico do responsável; cancelamento devolveu a reserva. Medição do tempo com vendedores ainda pendente.

---

## Fase 5 — validar monetização

### NEG-001 — testar limites do plano gratuito

**Prioridade:** P0  
**Estado:** Não iniciada

**Experimentos sugeridos:**

- Variante A: até 15 produtos ativos.
- Variante B: até 20 produtos ativos.
- Ambas: marca Feirafy, pedidos pelo WhatsApp e modalidades simples de entrega.

**Critério de decisão:** o limite deve permitir que o vendedor perceba valor antes do bloqueio, sem eliminar a necessidade do plano pago.

### NEG-002 — testar preço do plano Pro

**Prioridade:** P0  
**Estado:** Não iniciada  
**Dependência:** VAL-002

**Faixas iniciais:** `R$ 29,90`, `R$ 39,90` e `R$ 49,90` por mês.

**Recursos candidatos:** produtos ilimitados, pagamento online, estoque por variação, analytics, frete nacional e remoção da marca.

**Validação:** apresentar oferta real e solicitar pagamento ou compromisso explícito; intenção genérica de compra não conta como validação.

**Critério de aprovação:** pelo menos metade dos participantes ativos do piloto aceitar uma das ofertas, com meta mínima de 5 vendedores.

### NEG-003 — plano Equipe/Growth

**Prioridade:** P2  
**Estado:** Não iniciada

Validar somente depois do plano Pro:

- múltiplos atendentes;
- automações e recuperação de carrinho;
- domínio próprio;
- relatórios avançados;
- permissões e histórico de ações.

---

## Integrações futuras — não priorizar antes do piloto

### INT-001 — sincronização com TikTok/Meta

**Prioridade:** P2  
**Estado:** Não iniciada

- [ ] Validar disponibilidade e requisitos das APIs oficiais.
- [ ] Definir se a integração importa produtos, exporta catálogo ou sincroniza pedidos.
- [ ] Medir demanda antes de assumir manutenção de múltiplos canais.

Não bloquear o MVP por essa integração: links rastreáveis já permitem validar aquisição pelas redes sociais.

---

## Ordem recomendada

1. VAL-002 e VAL-003 — piloto direto e baseline.
2. PROD-001, PROD-002 e PROD-007 — compra com menos atrito.
3. PROD-004, PROD-005 e PROD-006 — operação eficiente para moda.
4. PROD-009, PROD-010 e PROD-011 — aquisição e gestão.
5. NEG-001 e NEG-002 — monetização real.
6. NEG-003 e INT-001 — expansão após evidência de uso.

## Registro de decisões

| Data | Tarefa | Evidência | Resultado | Decisão |
|---|---|---|---|---|
| 05/09/2026 | VAL-001 | Decisão do responsável pelo produto | Entrevista separada retirada do fluxo | Coletar descoberta qualitativa durante VAL-002 |
| 05/09/2026 | PROD-003/PROD-008 | Teste automatizado do carrinho com produto inexistente | Backend retorna IDs indisponíveis e frontend remove itens obsoletos | Manter e completar validação E2E |
| 05/09/2026 | VAL-002 | [Roteiro do piloto](PILOTO_FEIRAFY.md) | Material de recrutamento, sessão e acompanhamento criado | Iniciar com cinco vendedores |
| 05/09/2026 | VAL-003 | Testes automatizados, build e relatório de funil | Sete eventos implementados com corte por loja, origem e produto | Conferir em ensaio e tráfego real |
| 05/09/2026 | PROD-001 | `CheckoutTest::test_visitante_pode_iniciar_checkout_sem_criar_conta` + build frontend | Visitante inicia preferência e pedido fica associado à loja sem conta | Validar E2E e conversão |
| 28/09/2026 | PROD-002/004–011 | Suíte automatizada: 64 testes/251 asserções, TypeScript, ESLint e smoke HTTP na prévia | Implementação técnica pronta para ensaio interno; validação com vendedores e transação sandbox ainda pendentes | Fazer ensaio interno e iniciar o piloto acompanhado |
| 28/09/2026 | PROD-006/007/009/011 | Prévia Coolify: grade P/M/G e cores, peça única, quatro modalidades de entrega, link `wmgqzu0q` e pedido `01a0e64c-1b38-7344-aa05-9d16e49873b8` | Variação/origem/histórico conferidos; estoque voltou após cancelamento; API, loja e página de produto responderam HTTP 200 | Usar a loja-teste no ensaio interno; resultados com vendedores continuam pendentes |

## Acesso de demonstração na prévia

A lista canônica de contas e URLs de teste está em [ACESSOS_TESTE.md](ACESSOS_TESTE.md).

Use `https://feirafy-preview.137.131.205.250.sslip.io/loja-teste`.

| Perfil | E-mail | Senha |
|---|---|---|
| Lojista | `lojista.teste@feirafy.local` | `FeirafyDemo2026!` |
| Equipe | `equipe.teste@feirafy.local` | `FeirafyDemo2026!` |

As contas e os produtos são dados fictícios exclusivos da `loja-teste` na prévia.

## Definition of Done do produto

Uma tarefa só está `Aprovada` quando:

- [ ] critérios funcionais foram atendidos;
- [ ] testes proporcionais ao risco passaram;
- [ ] métricas/eventos necessários foram implementados;
- [ ] foi testada com vendedores ou compradores do público-alvo;
- [ ] evidência e resultado foram registrados neste documento;
- [ ] documentação de operação foi atualizada.
