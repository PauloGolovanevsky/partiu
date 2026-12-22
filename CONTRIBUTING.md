# Como contribuir

## Fluxo

1. A `main` deve estar sempre funcionando. Não faça commit direto nela.
2. Crie uma branch a partir da `main`: `feat/notificacoes-push`, `fix/login-google`, `docs/deploy`.
3. Rode `pnpm typecheck` e, se mexeu na web, `pnpm build:web`.
4. Abra um pull request. O CI precisa passar antes do merge.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português: `feat(mobile): adiciona lembrete de treino`.

Tipos: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`. Escopos: `web`, `mobile`, `shared`, `db`.

## Segredos

Nunca envie ao repositório a chave `service_role`, a senha do banco, tokens ou arquivos `.env`.
A chave `sb_publishable_` pode ficar no código: ela é pública por natureza e o acesso é controlado por RLS.
