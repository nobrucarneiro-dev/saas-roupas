# /docs — Documentação do Projeto SaaS Brás

Documentação técnica completa do projeto. Leia na ordem abaixo.

| Arquivo | Conteúdo |
|---|---|
| [00-visao-geral.md](./00-visao-geral.md) | Stack, fluxo principal, decisões técnicas |
| [01-schema-banco.md](./01-schema-banco.md) | Todas as tabelas, colunas, índices |
| [02-autenticacao.md](./02-autenticacao.md) | Roles, permissões, todos os fluxos de auth |
| [03-rotas-api.md](./03-rotas-api.md) | Referência completa de rotas + payloads |
| [04-storage-whatsapp.md](./04-storage-whatsapp.md) | Cloudflare R2, regras de upload, link WhatsApp |
| [05-feature-ia-conteudo.md](./05-feature-ia-conteudo.md) | Feature futura: IA para posts/anúncios (plano plus) |
| [06-melhorias.md](./06-melhorias.md) | 20 melhorias identificadas, críticas e recomendadas |
| [07-plano-desenvolvimento.md](./07-plano-desenvolvimento.md) | **Plano de execução para o Codex** — tarefas atômicas, prompts prontos |

---

## Como usar com o Codex CLI

O arquivo `07-plano-desenvolvimento.md` contém tarefas atômicas com:
- Contexto mínimo (cole no início da sessão)
- Prompt pronto para colar no Codex
- Uma sessão nova por tarefa para economizar tokens

Ordem de execução: T1.1 → T1.2 → ... → T2.1 → T2.2 → T3.1 → T5.1
