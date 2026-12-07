# Partiu

Plataforma para encontrar e organizar grupos de prática esportiva: corrida, pedal, trilha, beach tennis e mais 25 modalidades.
A tese: **o grupo e seus encontros recorrentes são o centro**, não o "match" entre desconhecidos. Quem treina descobre turmas por
proximidade, dia, nível e perfil (iniciantes, só mulheres, gratuito). Quem organiza publica a agenda fixa uma vez e acompanha
as presenças, sem abandonar o grupo de WhatsApp.

## Estrutura

```
apps/web        Next.js 15 (App Router) + Tailwind 4  → site e painel do organizador
apps/mobile     Expo SDK 58 (expo-router)             → app iOS e Android (onboarding em 5 etapas, abas Início/Explorar/Criar/Grupos/Você)
packages/shared Tipos do banco, validações (zod), formatação e camada de API usada pelos dois apps
supabase/       Migrations SQL (Postgres + PostGIS + RLS) e seed de demonstração
```

## Backend (Supabase)

Projeto `partiu` (região São Paulo, `sa-east-1`), já criado e com as migrations aplicadas.

| Recurso | Como funciona |
|---|---|
| Busca por proximidade | `search_groups()` com PostGIS (`ST_DWithin`), filtros de modalidade, nível, dia, iniciantes, só mulheres, gratuito e texto |
| Agenda fixa → encontros | Trigger + `pg_cron` diário geram os encontros das próximas 4 semanas a partir de `group_schedules` |
| Entrar / sair / aprovar | RPCs `join_group`, `leave_group`, `manage_member` (entrada aberta ou com aprovação) |
| Presença | `event_attendees` com limite de vagas e check-in feito só por admins |
| Chat | `messages` com Realtime, visível só para membros |
| WhatsApp do grupo | `group_private`, legível só por membros |
| Reivindicar grupo | Grupos cadastrados pela curadoria (`owner_id` nulo) podem ser reivindicados pelo organizador real (`group_claims`) |
| Segurança | RLS em todas as tabelas; campos sensíveis (`owner_id`, `verified`, contadores) protegidos por trigger |
| Mídia | Bucket público `media`, cada usuário escreve só na própria pasta |

Os 5 grupos de exemplo são fictícios (`is_demo = true`). Antes do lançamento:

```sql
delete from public.groups where is_demo;
```

Tarefas administrativas no painel do Supabase (SQL editor):

```sql
-- aprovar reivindicação: transfere o grupo para o organizador
update public.groups set owner_id = '<user_id>', is_claimed = true where id = '<group_id>';
insert into public.group_members (group_id, user_id, role) values ('<group_id>', '<user_id>', 'owner');
update public.group_claims set status = 'approved' where group_id = '<group_id>' and user_id = '<user_id>';

-- selo de verificado
update public.groups set verified = true where id = '<group_id>';
```

Para reproduzir o banco em outro projeto: aplique `supabase/migrations/*.sql` em ordem (ou `supabase db push`) e, se quiser os exemplos, rode `supabase/seed_demo.sql`.

## Login e cadastro

| Método | Web | App |
|---|---|---|
| Google | OAuth (redirect) | Navegador seguro do sistema + PKCE (funciona no Expo Go e em produção) |
| Apple | OAuth (redirect) | Nativo no iOS (`expo-apple-authentication`); pelo navegador no Android |
| E-mail + senha | ✓ | ✓ (mínimo 8 caracteres) |
| Código de 6 dígitos por e-mail (sem senha) | ✓ | ✓ |
| Recuperar senha | ✓ | ✓ |

Na App Store, quem oferece login com Google precisa oferecer também uma opção equivalente com foco em privacidade; o "Entrar com Apple" cumpre essa exigência (diretriz 4.8).

### Configuração necessária no Supabase (painel → Authentication)
1. **URL Configuration → Redirect URLs**: adicione `https://SEU-DOMINIO/auth/callback`, `http://localhost:3000/auth/callback`, `partiu://auth/callback` e `exp://**` (Expo Go).
2. **Providers → Google**: no Google Cloud Console crie um *OAuth Client ID* do tipo **Web application** com o redirect
   `https://oiafsflyenaagsfxsill.supabase.co/auth/v1/callback`. Cole o Client ID e o Secret no Supabase e ative.
3. **Providers → Apple**: na Apple Developer crie um *Services ID* com o mesmo redirect, gere a chave (.p8) e preencha no Supabase.
   Para o login nativo no iOS, adicione também o bundle `app.partiu` em *Client IDs*.
4. **Email Templates → Magic Link** e **Confirm signup**: inclua `{{ .Token }}` no corpo para enviar o código de 6 dígitos
   (ex.: "Seu código do Partiu é {{ .Token }}"). Sem isso o e-mail traz só o link, que também funciona.
5. **SMTP**: o envio padrão do Supabase tem limite baixo de e-mails por hora; para produção configure um SMTP próprio (Resend, SES, etc.).

## Perfil do atleta
Capa, foto, @, lema, pronomes, cidade, bio, meta atual, esportes (nível, desde quando, principal), rotina (dias e períodos),
até 3 perguntas de personalidade, recordes e conquistas (tempo com ritmo calculado, distância, altimetria ou conquista livre,
com prova, data e link de comprovação), galeria de até 12 fotos, troféus automáticos, estatísticas (treinos, semanas seguidas, grupos),
links para Instagram e Strava e privacidade (perfil completo público ou só para quem divide grupo).
Página pública em `/u/@username` (web) e `partiu://u/username` (app).

## Rodar localmente

Requisitos: Node 20+ e pnpm 10.

```bash
pnpm install
pnpm dev:web          # http://localhost:3000
pnpm dev:mobile       # abre o Expo; leia o QR code com o app Expo Go
                      # (Entrar com Apple nativo exige um development build: npx eas-cli build --profile development)
```

A URL e a chave publicável do Supabase já vêm como padrão em `packages/shared/src/constants.ts`.
Para apontar para outro projeto, use `.env.local` (web) ou `.env` (mobile) a partir dos arquivos `.env.example`.

## Deploy

### Web (Vercel)
1. Importe o repositório na Vercel.
2. **Root Directory:** `apps/web` (a Vercel detecta o pnpm workspace e instala a partir da raiz).
3. Variável de ambiente: `NEXT_PUBLIC_SITE_URL=https://seu-dominio`.
4. No Supabase, em **Authentication → URL Configuration**, coloque o domínio em *Site URL* e adicione
   `https://seu-dominio/auth/callback` em *Redirect URLs* (necessário para confirmação de e-mail e recuperação de senha).

### App (EAS)
```bash
cd apps/mobile
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --profile preview --platform android   # APK para testar
npx eas-cli build --profile production --platform all     # lojas
npx eas-cli submit --platform all
```
Para o mapa no Android em produção, crie uma chave do Google Maps SDK e adicione em `app.json` →
`android.config.googleMaps.apiKey`.

## Próximos passos sugeridos
- Login com Google e Apple (Supabase Auth → Providers)
- Notificações push (lembrete do treino, aprovação de entrada) com Expo Notifications + Edge Function
- Tela de moderação para reivindicações e denúncias
- Pagamento de mensalidade para assessorias (plano pro)
