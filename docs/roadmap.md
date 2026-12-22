# Roadmap

## Antes de publicar
- [ ] Testar com o banco real: cadastro, onboarding, criar grupo, entrar, confirmar presença, chat e upload de foto. Nada disso foi testado ainda.
- [ ] Alinhar os nomes em `supabase/migrations` com o histórico registrado no projeto `partiu`
- [ ] Configurar Google, Apple, modelos de e-mail e SMTP ([autenticação](autenticacao.md))
- [ ] Publicar a web na Vercel ([deploy](deploy.md))
- [ ] Definir o domínio. Os links compartilhados pelo app apontam para `partiu.app`, um endereço provisório
- [ ] Chave do Google Maps para o Android
- [ ] Apagar os grupos de demonstração
- [ ] Revisar termos e privacidade com um advogado (LGPD)
- [ ] Trocar as fotos provisórias por turmas brasileiras, com autorização de imagem
- [ ] Exclusão de conta dentro do app (exigida pela App Store)

## Qualidade
- [ ] Testes automatizados de `packages/shared` e das políticas de RLS
- [ ] ESLint e Prettier

## Próximas funcionalidades
- [ ] Validar com usuários se a cor pela hora do treino é entendida sem explicação
- [ ] Notificações push: lembrete de treino e aprovação de entrada
- [ ] Moderação de reivindicações e denúncias
- [ ] Painel do organizador no app (hoje só na web)
- [ ] Plano pro para assessorias, com mensalidades
- [ ] Nome e marca definitivos
