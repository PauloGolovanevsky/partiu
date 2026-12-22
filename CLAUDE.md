# Partiu

Monorepo pnpm: `apps/web` (Next.js), `apps/mobile` (Expo), `packages/shared`, `supabase/`. Leia `docs/arquitetura.md` antes de mudanças grandes.

- Interface, commits e documentação em português do Brasil.
- Telas seguem `docs/design-system.md`: cores e ícones vêm de `packages/shared`, sem emojis, e funcionam nos temas escuro e claro.
- Consultas ao Supabase usadas pelos dois apps ficam em `packages/shared`.
- Migrations aplicadas não são editadas; crie uma nova. Toda tabela tem RLS. Atualize `database.types.ts` junto.
- Antes de concluir: `pnpm typecheck`; na web, também `pnpm build:web`; no app, `pnpm build:mobile`.
- Trabalhe em branch e abra PR (`CONTRIBUTING.md`). O que falta fazer está em `docs/roadmap.md`.
