# Partiu

Plataforma para encontrar e organizar grupos de prática esportiva: corrida, pedal, trilha, beach tennis e outras modalidades.

A tese: **o grupo e seus encontros recorrentes são o centro**, não o "match" entre desconhecidos. Quem treina descobre turmas por
proximidade, dia, nível e perfil. Quem organiza publica a agenda fixa uma vez e acompanha as presenças, sem abandonar o WhatsApp.

> Em desenvolvimento (MVP). O código compila, mas os fluxos ainda não foram testados com o banco real. Veja o [roadmap](docs/roadmap.md).

## Estrutura

```
apps/web          Site e painel do organizador (Next.js 15, Tailwind 4)
apps/mobile       App iOS e Android (Expo SDK 58, expo-router)
packages/shared   Tipos, validações e camada de API usada pelos dois apps
supabase/         Migrations SQL e seed de demonstração
docs/             Documentação
```

## Começar

Requisitos: Node 22 e pnpm 10.

```bash
pnpm install
pnpm dev:web       # http://localhost:3000
pnpm dev:mobile    # Expo
```

A URL e a chave publicável do Supabase já vêm no código. Para usar outro projeto, copie os `.env.example` de cada app.

| Comando | O que faz |
|---|---|
| `pnpm typecheck` | Verifica os tipos de todos os pacotes |
| `pnpm build:web` | Gera o build do site |
| `pnpm build:mobile` | Empacota o app para Android, para checar se compila |

## Documentação

- [Arquitetura](docs/arquitetura.md)
- [Design system](docs/design-system.md)
- [Banco de dados](docs/banco-de-dados.md)
- [Autenticação](docs/autenticacao.md)
- [Deploy](docs/deploy.md)
- [Roadmap](docs/roadmap.md)
- [Como contribuir](CONTRIBUTING.md)
