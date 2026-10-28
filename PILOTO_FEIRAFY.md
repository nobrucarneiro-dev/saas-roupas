# Piloto acompanhado — Feirafy

**Início planejado:** setembro de 2026  
**Tarefa relacionada:** VAL-002 do [plano de validação](PLANO_VALIDACAO_PRODUTO.md)  
**Objetivo:** verificar, durante o uso real, se pequenos vendedores de moda, artesanato, autopeças e cosméticos/perfumes conseguem publicar produtos, divulgar a loja, registrar vendas de balcão e receber pedidos com menos trabalho manual.

O piloto substitui uma rodada separada de entrevistas. As perguntas de descoberta devem acontecer enquanto o participante executa tarefas reais, sem transformar a sessão em uma apresentação comercial.

## Participantes

Selecionar de 5 a 10 pessoas que vendam produtos pelo Instagram, TikTok, WhatsApp ou em ponto físico. Incluir ao menos um vendedor de cada perfil, priorizando variedade de volume e maturidade digital.

Não registrar neste documento CPF, endereço residencial, senha, dados de cartão ou qualquer outro dado pessoal desnecessário. Identificar cada participante por um código, como `V01`.

| Código | Segmento | Canal principal | Vendas/semana antes do piloto | Método atual | Status |
|---|---|---:|---:|---|---|
| V01 | Moda | _preencher_ |  | _preencher_ | Convidar |
| V02 | Moda | _preencher_ |  | _preencher_ | Convidar |
| V03 | Artesanato | _preencher_ |  | _preencher_ | Convidar |
| V04 | Autopeças | _preencher_ |  | _preencher_ | Convidar |
| V05 | Cosméticos/perfumes | _preencher_ |  | _preencher_ | Convidar |

## Preparação

- [x] Ambiente local disponível em Docker.
- [x] Usuários, lojas e produtos fictícios disponíveis para ensaio interno.
- [x] Eventos do funil implementados sem armazenar dados pessoais do visitante.
- [x] Relatório de 30 dias por loja, origem e produto disponível na API; totais e origens aparecem no dashboard.
- [x] Lojas fictícias de moda, artesanato, autopeças e cosméticos/perfumes disponíveis localmente.
- [x] Venda no balcão com baixa no estoque compartilhado disponível para ensaio.
- [ ] Executar ensaio interno completo com os usuários fictícios.
- [ ] Escolher os primeiros cinco vendedores.
- [ ] Definir data de início e responsável pelo acompanhamento.
- [ ] Criar uma loja separada para cada participante no ambiente escolhido para o piloto.
- [ ] Confirmar consentimento para observação e uso agregado das métricas.

## Roteiro da primeira sessão

1. Pedir ao vendedor que mostre como publica e recebe um pedido hoje.
2. Iniciar o cronômetro quando ele começar o cadastro na Feirafy.
3. Deixar que cadastre a loja e o primeiro produto com o mínimo de orientação possível.
4. Pedir que copie e publique um link rastreável no canal que já utiliza.
5. Simular uma compra completa antes de divulgar para clientes reais.
6. Se houver venda presencial, registrar uma venda em `/painel/pdv` e conferir a baixa na loja pública.
7. Registrar bloqueios, dúvidas, campos ausentes, passos manuais e qualquer abandono.
8. Ao final, perguntar apenas o que não ficou visível durante o uso: o que ainda faria fora da plataforma e quanto tempo isso consome.

## Links rastreáveis

Adicionar `src` ao link compartilhado. O valor aceita letras, números, `_` e `-`.

```text
http://localhost:3000/minhaloja?src=instagram
http://localhost:3000/minhaloja?src=tiktok
http://localhost:3000/minhaloja?src=whatsapp
```

No piloto fora da máquina local, substituir o domínio pelo endereço real do ambiente de teste. Usar uma origem consistente por canal; não incluir nome, telefone ou outro identificador pessoal na URL.

## Registro por participante

Duplicar a tabela para cada vendedor.

| Campo | Resultado |
|---|---|
| Código do participante | V__ |
| Data e responsável | _preencher_ |
| Início/fim da configuração | _preencher_ |
| Tempo até o primeiro produto publicado | _preencher_ |
| Quantidade de produtos publicados | _preencher_ |
| Perfil e campos de produto adequados? | Sim / Parcial / Não — explicar |
| Link compartilhado e origem | _preencher_ |
| Vendas de balcão registradas | _preencher_ |
| Divergência de estoque observada | _preencher_ |
| Tarefas que continuaram manuais | _preencher_ |
| Bloqueios ou erros encontrados | _preencher_ |
| Ajuda necessária | _preencher_ |
| Voltaria a usar sem acompanhamento? | Sim / Não / Incerto |
| Pagaria pela solução hoje? Por qual resultado? | _preencher_ |

## Acompanhamento diário

Extrair os números do dashboard/API e registrar apenas totais agregados.

| Data | Loja/código | Visitas | Produtos vistos | Carrinhos | Checkouts | Pagamentos iniciados | Pagamentos aprovados | WhatsApp | Observações |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
|  |  |  |  |  |  |  |  |  |  |

Eventos medidos: `store_view`, `product_view`, `add_to_cart`, `checkout_start`, `payment_created`, `payment_approved` e `whatsapp_click`.

## Revisão semanal

Calcular:

- tempo mediano até o primeiro produto;
- percentual de vendedores que compartilharam um link;
- conversão de visita em carrinho e checkout;
- conversão de checkout em pagamento aprovado;
- quantidade e tipo de tarefas resolvidas fora da plataforma;
- campos de produto ausentes ou ignorados em cada segmento;
- vendas presenciais registradas e qualquer divergência entre estoque do balcão e online;
- vendedores que usariam novamente e motivo;
- problemas repetidos por três ou mais participantes.

VAL-002 é aprovada quando pelo menos cinco vendedores publicarem links e receberem pedidos reais ou demonstrarem uso recorrente por uma semana. VAL-003 só é aprovada após os eventos do relatório serem conferidos contra ações conhecidas no ensaio e no piloto.

## Decisão ao final

Registrar no [plano de validação](PLANO_VALIDACAO_PRODUTO.md): evidências, métricas, resultado e uma decisão explícita para cada hipótese: manter, ajustar ou remover. Não ampliar integrações ou planos pagos antes de identificar qual resultado recorrente gera disposição real de pagamento.
