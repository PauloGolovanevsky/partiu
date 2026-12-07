-- lat/lng explícitos (mais simples para os clientes); location derivada
alter table public.groups add column lat double precision check (lat between -90 and 90),
                          add column lng double precision check (lng between -180 and 180);

create or replace function private.groups_sync_location()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := extensions.st_setsrid(extensions.st_makepoint(new.lng, new.lat), 4326)::extensions.geography;
  else
    new.location := null;
  end if;
  return new;
end; $$;
create trigger groups_sync_location before insert or update of lat, lng on public.groups
  for each row execute function private.groups_sync_location();

-- ============ BUSCA ============
create or replace function public.search_groups(
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_km double precision default 30,
  p_sport text default null,
  p_level public.skill_level default null,
  p_beginner boolean default null,
  p_women_only boolean default null,
  p_free boolean default null,
  p_weekday smallint default null,
  p_query text default null,
  p_limit int default 30,
  p_offset int default 0
)
returns table (
  id uuid, slug text, name text, description text, city text, neighborhood text,
  sport_slug text, sport_name text, sport_emoji text, level public.skill_level,
  beginner_friendly boolean, women_only boolean, is_free boolean, verified boolean,
  is_claimed boolean, member_count int, cover_url text, lat double precision, lng double precision,
  distance_km double precision, next_event_at timestamptz, weekdays smallint[]
)
language sql stable security invoker set search_path = '' as $$
  with origin as (
    select case when p_lat is not null and p_lng is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end as pt
  )
  select g.id, g.slug, g.name, left(g.description, 280), g.city, g.neighborhood,
         s.slug, s.name, s.emoji, g.level, g.beginner_friendly, g.women_only, g.is_free, g.verified,
         g.is_claimed, g.member_count, g.cover_url, g.lat, g.lng,
         case when o.pt is not null and g.location is not null
              then round((extensions.st_distance(g.location, o.pt) / 1000.0)::numeric, 1)::double precision end,
         (select min(e.starts_at) from public.events e where e.group_id = g.id and e.starts_at > now() and not e.cancelled),
         (select array_agg(distinct sc.weekday order by sc.weekday) from public.group_schedules sc where sc.group_id = g.id and sc.active)
  from public.groups g
  join public.sports s on s.id = g.sport_id
  cross join origin o
  where g.is_public
    and (p_sport is null or s.slug = p_sport)
    and (p_level is null or g.level = p_level or g.level = 'todos')
    and (p_beginner is null or not p_beginner or g.beginner_friendly)
    and (p_women_only is null or not p_women_only or g.women_only)
    and (p_free is null or not p_free or g.is_free)
    and (p_weekday is null or exists (select 1 from public.group_schedules sc where sc.group_id = g.id and sc.active and sc.weekday = p_weekday))
    and (p_query is null or p_query = '' or
         extensions.unaccent(lower(g.name || ' ' || g.description || ' ' || g.city || ' ' || coalesce(g.neighborhood,'')))
           like '%' || extensions.unaccent(lower(p_query)) || '%')
    and (o.pt is null or g.location is null or extensions.st_dwithin(g.location, o.pt, p_radius_km * 1000))
  order by
    case when o.pt is not null and g.location is not null then extensions.st_distance(g.location, o.pt) end asc nulls last,
    g.verified desc, g.member_count desc, g.created_at desc
  limit least(p_limit, 100) offset p_offset;
$$;

-- ============ ENTRAR / SAIR ============
create or replace function public.join_group(p_group_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); pol public.join_policy; pub boolean; st public.member_status;
begin
  if uid is null then raise exception 'Faça login para entrar no grupo'; end if;
  select join_policy, is_public into pol, pub from public.groups where id = p_group_id;
  if not found or not pub then raise exception 'Grupo não encontrado'; end if;
  st := case when pol = 'open' then 'active'::public.member_status else 'pending'::public.member_status end;
  insert into public.group_members (group_id, user_id, role, status)
  values (p_group_id, uid, 'member', st)
  on conflict (group_id, user_id) do nothing;
  select status into st from public.group_members where group_id = p_group_id and user_id = uid;
  return st::text;
end; $$;

create or replace function public.leave_group(p_group_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if exists (select 1 from public.group_members where group_id = p_group_id and user_id = uid and role = 'owner') then
    raise exception 'O dono não pode sair do grupo. Transfira a administração ou exclua o grupo.';
  end if;
  delete from public.group_members where group_id = p_group_id and user_id = uid;
  delete from public.event_attendees a using public.events e
   where a.event_id = e.id and e.group_id = p_group_id and a.user_id = uid and e.starts_at > now();
end; $$;

create or replace function public.manage_member(p_group_id uuid, p_user_id uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(p_group_id) then raise exception 'Sem permissão'; end if;
  if exists (select 1 from public.group_members where group_id = p_group_id and user_id = p_user_id and role = 'owner') then
    raise exception 'Não é possível alterar o dono';
  end if;
  case p_action
    when 'approve' then update public.group_members set status = 'active' where group_id = p_group_id and user_id = p_user_id;
    when 'promote' then update public.group_members set role = 'admin' where group_id = p_group_id and user_id = p_user_id and status = 'active';
    when 'demote'  then update public.group_members set role = 'member' where group_id = p_group_id and user_id = p_user_id;
    when 'remove'  then delete from public.group_members where group_id = p_group_id and user_id = p_user_id;
    else raise exception 'Ação inválida';
  end case;
end; $$;

revoke execute on function public.join_group(uuid) from public, anon;
revoke execute on function public.leave_group(uuid) from public, anon;
revoke execute on function public.manage_member(uuid, uuid, text) from public, anon;
grant execute on function public.join_group(uuid) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.manage_member(uuid, uuid, text) to authenticated;
revoke execute on function private.materialize_events(uuid, int) from public, anon, authenticated;

-- ============ CRON: gera encontros das agendas diariamente ============
create extension if not exists pg_cron;
select cron.schedule('materialize-events', '15 6 * * *', $$select private.materialize_events(null, 28)$$);
