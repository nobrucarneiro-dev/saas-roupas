# Feature: IA para Criação de Posts e Anúncios

> Status: planejada para plano **plus**

## Objetivo
Permitir que lojistas criem posts para Instagram e anúncios (Meta Ads) diretamente da plataforma, usando IA com base nos produtos cadastrados.

---

## Onde se encaixa no produto
- Disponível apenas no plano **plus**
- Acesso via painel do lojista: `/painel/conteudo`
- Contexto automático: nome da loja, produtos, preços, fotos já cadastradas

---

## Fluxo do usuário

```
1. Lojista acessa "Criar conteúdo"
2. Seleciona produto(s) como base
3. Escolhe tipo: Post Instagram / Story / Anúncio (Meta Ads)
4. Escolhe tom: Divertido / Profissional / Urgente / Informativo
5. IA gera: legenda + sugestão de hashtags + copy do anúncio
6. Lojista edita se quiser → copia ou agenda (futuro)
```

---

## Entradas para a IA

```json
{
  "tipo": "post_instagram",
  "tom": "divertido",
  "produto": {
    "name": "Camiseta Básica",
    "price": 49.90,
    "description": "100% algodão, disponível em P/M/G/GG",
    "image_url": "https://..."
  },
  "loja": {
    "name": "Loja do Pai",
    "instagram": "@lojadopai",
    "whatsapp": "5511999999999"
  }
}
```

## Saídas esperadas da IA

```json
{
  "legenda": "...",
  "hashtags": ["#moda", "#camiseta", "#bras"],
  "copy_anuncio": "...",
  "cta": "Clique no link da bio para comprar!"
}
```

---

## Implementação técnica

### Backend (Laravel)
```
POST /api/painel/conteudo/gerar
middleware: auth:sanctum, role:tenant_owner, plan:plus

body: {
  product_id: uuid,
  tipo: enum('post_instagram', 'story', 'anuncio_meta'),
  tom: enum('divertido', 'profissional', 'urgente', 'informativo')
}
```

### Integração com IA
- Chamar API da OpenAI (GPT-4o) ou Anthropic (Claude) via HTTP no backend Laravel
- System prompt fixo com contexto da plataforma
- Injetar dados do produto e da loja no user prompt
- Retornar JSON estruturado

### System prompt base
```
Você é um especialista em marketing para pequenos lojistas brasileiros do Brás.
Crie conteúdo autêntico, direto e que converta.
Sempre inclua o preço, mencione o WhatsApp para compra e adapte ao tom solicitado.
Responda APENAS em JSON com os campos: legenda, hashtags, copy_anuncio, cta.
```

### Tabela de controle de uso (rate limiting por tenant)
```sql
ai_content_generations
  id          uuid PK
  tenant_id   uuid FK → tenants.id
  product_id  uuid FK → products.id
  tipo        varchar
  tom         varchar
  resultado   json    -- resposta da IA salva para reuso
  created_at  timestamp
```

### Limites por plano
| Plano | Gerações/mês |
|---|---|
| basic | 0 (bloqueado) |
| plus | 100 |

---

## Roadmap desta feature

- [ ] Fase 5A: endpoint de geração com OpenAI/Anthropic
- [ ] Fase 5B: UI no painel com preview da legenda
- [ ] Fase 5C: histórico de conteúdos gerados
- [ ] Fase 5D: agendamento de posts via Meta Graph API (opcional)

---

## Considerações de custo
- Usar GPT-4o-mini para reduzir custo (suficiente para copywriting)
- Cache por 24h se mesmo produto + mesmo tipo + mesmo tom
- Custo estimado: ~$0.001 por geração com 4o-mini
- Embutir custo na margem do plano plus
