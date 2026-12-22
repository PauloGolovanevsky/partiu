# Arquitetura

Monorepo pnpm com dois apps e um pacote compartilhado. Os apps falam direto com o Supabase; não há servidor próprio.

```
apps/web ─────┐
              ├── @partiu/shared ── Supabase (Postgres + PostGIS, Auth, Realtime, Storage)
apps/mobile ──┘
```

## `packages/shared`

| Arquivo | Conteúdo |
|---|---|
| `api.ts` | Acesso a grupos, membros, agenda, encontros, chat e mídia |
| `profile.ts` | Perfil do atleta: recordes, troféus, perguntas, validação e API |
| `validation.ts` | Schemas zod dos formulários |
| `format.ts` | Datas, distâncias e textos em pt-BR |
| `constants.ts` | Rótulos, URL e chave publicável do Supabase |
| `database.types.ts` | Tipos do banco |

Consultas usadas pelos dois apps ficam aqui, não nas telas.

## `apps/web` (Next.js 15, App Router)

| Rota | Tela |
|---|---|
| `/` | Página inicial com as próximas saídas |
| `/explorar` | Busca com filtros e mapa |
| `/g/[slug]`, `/g/[slug]/gerenciar` | Grupo e painel do organizador |
| `/e/[id]` | Encontro e presença |
| `/u/[username]` | Perfil público |
| `/perfil`, `/minha-agenda`, `/criar` | Área logada (protegida em `src/middleware.ts`) |

## `apps/mobile` (Expo SDK 58, expo-router)

| Pasta | Telas |
|---|---|
| `app/(auth)` | Boas-vindas, cadastro, login e e-mail |
| `app/onboarding` | Cinco etapas do primeiro acesso |
| `app/(tabs)` | Início, Explorar, Criar, Grupos, Você |
| `app/g`, `app/e`, `app/u`, `app/chat`, `app/perfil` | Grupo, encontro, perfil, chat e edição |

O redirecionamento por sessão e onboarding fica em `app/_layout.tsx`. Cores e fontes ficam em `src/theme.ts`.

## Perfil do atleta
Capa, foto, @, lema, pronomes, cidade, bio, meta atual, esportes (nível, desde quando, principal), rotina (dias e períodos),
até 3 perguntas de personalidade, recordes e conquistas (tempo com ritmo calculado, distância, altimetria ou conquista livre,
com prova, data e link de comprovação), galeria de até 12 fotos, troféus automáticos, estatísticas (treinos, semanas seguidas, grupos),
links para Instagram e Strava e privacidade (perfil completo público ou só para quem divide grupo).
Página pública em `/u/username` (web) e `partiu://u/username` (app).
