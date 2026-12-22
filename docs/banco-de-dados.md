# Banco de dados (Supabase)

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

## Migrations

Para reproduzir o banco em um projeto **novo**, aplique `supabase/migrations/*.sql` em ordem e, se quiser os exemplos, rode `supabase/seed_demo.sql`.

> **Atenção:** no projeto `partiu` as migrations foram aplicadas pela API, com outros identificadores de versão. Não rode
> `supabase db push` nele antes de alinhar o histórico (veja o [roadmap](roadmap.md)), porque a CLI tentaria aplicar tudo de novo.

Regras para mudar o banco:
1. Crie um arquivo novo em `supabase/migrations/`; nunca edite um que já foi aplicado.
2. Toda tabela nova precisa de RLS ativado e de políticas.
3. Atualize `packages/shared/src/database.types.ts` no mesmo PR.
