# Visão Geral — SaaS de Vendas para Lojistas

## O que é
Plataforma multi-tenant que transforma o Instagram de lojistas em funil de vendas estruturado.
Cada lojista tem loja pública com catálogo e botão de compra via WhatsApp. Planos superiores: checkout com pagamento direto.

## Fluxo principal
```
Instagram → link na bio → loja pública → produto → botão WhatsApp → pedido registrado
```

## Stack
| Camada | Tecnologia |
|---|---|
| Backend API | Laravel 11 (PHP 8.3) |
| Frontend/Painel | Next.js 14 (App Router) |
| Banco | PostgreSQL 16 |
| Cache/Filas | Redis 7 |
| Storage | Cloudflare R2 (S3-compatible) |
| Proxy | Nginx |
| Infra | Docker + Docker Compose |

## Multi-tenancy
- Identificação por `slug` na URL: `lojadopai.seudominio.com`
- Todo model com `tenant_id` obrigatório
- Trait `BelongsToTenant` garante escopo automático nas queries

## Planos
| Plano | Produtos | Checkout | IA de Conteúdo |
|---|---|---|---|
| basic | até 50 | WhatsApp | — |
| plus | ilimitado | Online + WhatsApp | ✓ (futuro) |

## Decisões técnicas
- Laravel (não NestJS): velocidade no MVP, desenvolvedor já domina
- PostgreSQL: JSON e UUID nativos
- Redis para filas: eventos de analytics assíncronos
- Cloudflare R2: sem custo de egress, CDN gratuita
- Sanctum cookie-based: token nunca exposto no JS (mais seguro que JWT para SPA)
- Role como enum em `users`: simples para MVP
