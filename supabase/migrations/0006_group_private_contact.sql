-- Link de WhatsApp visível só para membros
create table public.group_private (
  group_id uuid primary key references public.groups(id) on delete cascade,
  whatsapp_url text check (whatsapp_url is null or whatsapp_url ~ '^https://(chat\.whatsapp\.com|wa\.me|whatsapp\.com)/'),
  updated_at timestamptz not null default now()
);
alter table public.group_private enable row level security;

create policy "membros veem contato" on public.group_private for select to authenticated
  using (private.is_member(group_id));
create policy "admin grava contato" on public.group_private for insert to authenticated
  with check (private.is_admin(group_id));
create policy "admin edita contato" on public.group_private for update to authenticated
  using (private.is_admin(group_id)) with check (private.is_admin(group_id));

insert into public.group_private (group_id, whatsapp_url)
select id, whatsapp_url from public.groups where whatsapp_url is not null;

alter table public.groups drop column whatsapp_url;
