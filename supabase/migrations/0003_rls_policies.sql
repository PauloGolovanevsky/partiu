alter table public.sports enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_sports enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_schedules enable row level security;
alter table public.events enable row level security;
alter table public.event_attendees enable row level security;
alter table public.messages enable row level security;
alter table public.group_claims enable row level security;
alter table public.reports enable row level security;

-- sports
create policy "sports leitura pública" on public.sports for select using (true);

-- profiles
create policy "perfis leitura pública" on public.profiles for select using (true);
create policy "perfil próprio update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- profile_sports
create policy "modalidades do perfil leitura" on public.profile_sports for select using (true);
create policy "modalidades do perfil escrita" on public.profile_sports for all to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- groups
create policy "grupos visíveis" on public.groups for select
  using (is_public or private.is_member(id));
create policy "criar grupo" on public.groups for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "admin edita grupo" on public.groups for update to authenticated
  using (private.is_admin(id)) with check (private.is_admin(id));
create policy "dono exclui grupo" on public.groups for delete to authenticated
  using (owner_id = (select auth.uid()));

-- group_members (escrita apenas via RPC)
create policy "membros visíveis" on public.group_members for select
  using (private.can_view_group(group_id) and (status = 'active' or user_id = (select auth.uid()) or private.is_admin(group_id)));

-- schedules
create policy "agenda visível" on public.group_schedules for select using (private.can_view_group(group_id));
create policy "admin gerencia agenda" on public.group_schedules for all to authenticated
  using (private.is_admin(group_id)) with check (private.is_admin(group_id));

-- events
create policy "encontros visíveis" on public.events for select using (private.can_view_group(group_id));
create policy "admin cria encontro" on public.events for insert to authenticated
  with check (private.is_admin(group_id) and created_by = (select auth.uid()));
create policy "admin edita encontro" on public.events for update to authenticated
  using (private.is_admin(group_id)) with check (private.is_admin(group_id));
create policy "admin exclui encontro" on public.events for delete to authenticated
  using (private.is_admin(group_id));

-- attendees
create policy "presenças visíveis" on public.event_attendees for select
  using (private.can_view_group((select e.group_id from public.events e where e.id = event_id)));
create policy "membro confirma presença" on public.event_attendees for insert to authenticated
  with check (user_id = (select auth.uid())
              and private.is_member((select e.group_id from public.events e where e.id = event_id)));
create policy "membro altera presença" on public.event_attendees for update to authenticated
  using (user_id = (select auth.uid()) or private.is_admin((select e.group_id from public.events e where e.id = event_id)))
  with check (user_id = (select auth.uid()) or private.is_admin((select e.group_id from public.events e where e.id = event_id)));
create policy "membro remove presença" on public.event_attendees for delete to authenticated
  using (user_id = (select auth.uid()));

-- messages
create policy "membros leem chat" on public.messages for select to authenticated
  using (private.is_member(group_id));
create policy "membros escrevem chat" on public.messages for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(group_id));
create policy "autor apaga mensagem" on public.messages for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_admin(group_id));

-- claims
create policy "ver próprias reivindicações" on public.group_claims for select to authenticated
  using (user_id = (select auth.uid()));
create policy "reivindicar grupo" on public.group_claims for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending'
              and exists (select 1 from public.groups g where g.id = group_id and not g.is_claimed));

-- reports
create policy "denunciar" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

-- realtime do chat
alter publication supabase_realtime add table public.messages;
