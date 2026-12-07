-- ============ HELPERS (schema privado, não exposto na API) ============
create or replace function private.is_member(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members m
    where m.group_id = p_group and m.user_id = (select auth.uid()) and m.status = 'active');
$$;

create or replace function private.is_admin(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members m
    where m.group_id = p_group and m.user_id = (select auth.uid())
      and m.status = 'active' and m.role in ('owner','admin'));
$$;

create or replace function private.can_view_group(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups g where g.id = p_group and g.is_public)
      or private.is_member(p_group);
$$;

grant usage on schema private to anon, authenticated;
grant execute on all functions in schema private to anon, authenticated;

-- ============ updated_at ============
create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();
create trigger groups_touch before update on public.groups
  for each row execute function private.touch_updated_at();

-- ============ Perfil automático no cadastro ============
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), ''),
          new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ============ Grupo: slug + dono como membro ============
create or replace function private.groups_before_insert()
returns trigger language plpgsql set search_path = '' as $$
declare base text;
begin
  base := trim(both '-' from regexp_replace(lower(extensions.unaccent(new.name)), '[^a-z0-9]+', '-', 'g'));
  new.slug := left(base, 60) || '-' || substr(replace(new.id::text, '-', ''), 1, 6);
  if new.is_demo is not true and new.owner_id is distinct from (select auth.uid()) and (select auth.uid()) is not null then
    raise exception 'owner_id deve ser o usuário autenticado';
  end if;
  new.is_claimed := new.owner_id is not null;
  new.verified := false;
  new.member_count := 0;
  return new;
end; $$;

create trigger groups_before_insert before insert on public.groups
  for each row execute function private.groups_before_insert();

create or replace function private.groups_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.owner_id is not null then
    insert into public.group_members (group_id, user_id, role, status)
    values (new.id, new.owner_id, 'owner', 'active')
    on conflict do nothing;
  end if;
  return new;
end; $$;

create trigger groups_after_insert after insert on public.groups
  for each row execute function private.groups_after_insert();

-- Campos protegidos que o cliente não pode alterar
create or replace function private.groups_protect()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated','anon') then
    new.owner_id := old.owner_id;
    new.verified := old.verified;
    new.is_claimed := old.is_claimed;
    new.member_count := old.member_count;
    new.is_demo := old.is_demo;
    new.slug := old.slug;
  end if;
  return new;
end; $$;

create trigger groups_protect before update on public.groups
  for each row execute function private.groups_protect();

-- ============ Contador de membros ============
create or replace function private.refresh_member_count()
returns trigger language plpgsql security definer set search_path = '' as $$
declare gid uuid := coalesce(new.group_id, old.group_id);
begin
  update public.groups g set member_count =
    (select count(*) from public.group_members m where m.group_id = gid and m.status = 'active')
  where g.id = gid;
  return null;
end; $$;

create trigger group_members_count after insert or update or delete on public.group_members
  for each row execute function private.refresh_member_count();

-- ============ Agenda recorrente -> encontros ============
create or replace function private.materialize_events(p_group uuid default null, p_days int default 28)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.events (group_id, schedule_id, title, description, starts_at, ends_at, meeting_point, location)
  select s.group_id, s.id, s.title, s.notes,
         (d::date + s.start_time) at time zone g.timezone,
         ((d::date + s.start_time) at time zone g.timezone) + make_interval(mins => s.duration_min),
         coalesce(s.meeting_point, g.meeting_point), g.location
  from public.group_schedules s
  join public.groups g on g.id = s.group_id
  cross join lateral generate_series((now() at time zone g.timezone)::date,
                                     (now() at time zone g.timezone)::date + p_days, interval '1 day') d
  where s.active
    and (p_group is null or s.group_id = p_group)
    and extract(dow from d) = s.weekday
    and ((d::date + s.start_time) at time zone g.timezone) > now()
  on conflict (schedule_id, starts_at) do nothing;
  get diagnostics n = row_count;
  return n;
end; $$;

create or replace function private.schedules_after_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' or tg_op = 'DELETE' then
    delete from public.events e
     where e.schedule_id = old.id and e.starts_at > now() and e.going_count = 0;
  end if;
  if tg_op <> 'DELETE' then
    perform private.materialize_events(new.group_id, 28);
  end if;
  return null;
end; $$;

create trigger schedules_after_change after insert or update or delete on public.group_schedules
  for each row execute function private.schedules_after_change();

-- ============ RSVP: capacidade e contador ============
create or replace function private.attendee_check_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare cap int; cnt int; is_cancelled boolean;
begin
  select capacity, going_count, cancelled into cap, cnt, is_cancelled from public.events where id = new.event_id for update;
  if is_cancelled then raise exception 'Este encontro foi cancelado'; end if;
  if new.status = 'going' and cap is not null
     and (tg_op = 'INSERT' or old.status <> 'going') and cnt >= cap then
    raise exception 'Encontro lotado';
  end if;
  if current_user in ('authenticated','anon') and (tg_op = 'INSERT' or new.checked_in_at is distinct from old.checked_in_at) then
    if not private.is_admin((select group_id from public.events where id = new.event_id)) then
      new.checked_in_at := case when tg_op = 'INSERT' then null else old.checked_in_at end;
    end if;
  end if;
  return new;
end; $$;

create trigger attendees_capacity before insert or update on public.event_attendees
  for each row execute function private.attendee_check_capacity();

create or replace function private.refresh_going_count()
returns trigger language plpgsql security definer set search_path = '' as $$
declare eid uuid := coalesce(new.event_id, old.event_id);
begin
  update public.events e set going_count =
    (select count(*) from public.event_attendees a where a.event_id = eid and a.status = 'going')
  where e.id = eid;
  return null;
end; $$;

create trigger attendees_count after insert or update or delete on public.event_attendees
  for each row execute function private.refresh_going_count();
