-- Perfil rico do atleta: identidade, personalidade, recordes, galeria e estatísticas
create type public.profile_visibility as enum ('public', 'groups');
create type public.record_kind as enum ('time', 'distance', 'elevation', 'milestone');

alter table public.profiles
  add column username text unique check (username ~ '^[a-z0-9_.]{3,24}$'),
  add column cover_url text,
  add column tagline text check (char_length(tagline) <= 80),
  add column current_goal text check (char_length(current_goal) <= 140),
  add column pronouns text check (char_length(pronouns) <= 20),
  add column instagram text check (char_length(instagram) <= 60),
  add column strava_url text check (strava_url is null or strava_url ~ '^https://(www\.)?strava\.com/'),
  add column preferred_days smallint[] not null default '{}',
  add column preferred_periods text[] not null default '{}',
  add column visibility public.profile_visibility not null default 'public',
  add column onboarded boolean not null default false;

alter table public.profile_sports
  add column since_year smallint check (since_year between 1950 and 2100),
  add column is_primary boolean not null default false;

-- Prompts estilo "conte sobre você" (até 3 por perfil)
create table public.profile_prompts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  prompt_key text not null check (char_length(prompt_key) between 2 and 40),
  answer text not null check (char_length(answer) between 1 and 240),
  sort smallint not null default 0,
  unique (profile_id, prompt_key)
);

-- Recordes pessoais e conquistas
create table public.personal_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  sport_id smallint references public.sports(id) on delete set null,
  kind public.record_kind not null,
  title text not null check (char_length(title) between 2 and 80),     -- ex.: "Meia maratona", "Maior pedal"
  value_seconds int check (value_seconds > 0),                          -- kind = time
  value_meters int check (value_meters > 0),                            -- kind = distance/elevation
  event_name text check (char_length(event_name) <= 120),               -- ex.: "Maratona de SP 2026"
  achieved_on date,
  proof_url text check (proof_url is null or proof_url ~ '^https://'),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  check (
    (kind = 'time' and value_seconds is not null) or
    (kind in ('distance', 'elevation') and value_meters is not null) or
    (kind = 'milestone')
  )
);
create index personal_records_profile_idx on public.personal_records (profile_id);

-- Galeria de fotos
create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  url text not null check (url ~ '^https://'),
  caption text check (char_length(caption) <= 140),
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);
create index profile_photos_profile_idx on public.profile_photos (profile_id, sort);

-- Limites por perfil
create or replace function private.enforce_profile_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if tg_table_name = 'profile_photos' then
    select count(*) into n from public.profile_photos where profile_id = new.profile_id;
    if n >= 12 then raise exception 'Limite de 12 fotos na galeria'; end if;
  elsif tg_table_name = 'profile_prompts' then
    select count(*) into n from public.profile_prompts where profile_id = new.profile_id;
    if n >= 3 then raise exception 'Escolha no máximo 3 perguntas'; end if;
  elsif tg_table_name = 'personal_records' then
    select count(*) into n from public.personal_records where profile_id = new.profile_id;
    if n >= 30 then raise exception 'Limite de 30 recordes'; end if;
  end if;
  return new;
end; $$;

create trigger profile_photos_limit before insert on public.profile_photos for each row execute function private.enforce_profile_limits();
create trigger profile_prompts_limit before insert on public.profile_prompts for each row execute function private.enforce_profile_limits();
create trigger personal_records_limit before insert on public.personal_records for each row execute function private.enforce_profile_limits();

-- Quem pode ver os detalhes do perfil: público, a própria pessoa ou quem divide um grupo
create or replace function private.can_view_profile(p_profile uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_profile = (select auth.uid())
      or exists (select 1 from public.profiles p where p.id = p_profile and p.visibility = 'public')
      or exists (
        select 1 from public.group_members a
        join public.group_members b on b.group_id = a.group_id
        where a.user_id = p_profile and a.status = 'active'
          and b.user_id = (select auth.uid()) and b.status = 'active'
      );
$$;
grant execute on function private.can_view_profile(uuid) to anon, authenticated;

alter table public.profile_prompts enable row level security;
alter table public.personal_records enable row level security;
alter table public.profile_photos enable row level security;

create policy "prompts visíveis" on public.profile_prompts for select using (private.can_view_profile(profile_id));
create policy "prompts próprios" on public.profile_prompts for all to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

create policy "recordes visíveis" on public.personal_records for select using (private.can_view_profile(profile_id));
create policy "recordes próprios" on public.personal_records for all to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

create policy "fotos visíveis" on public.profile_photos for select using (private.can_view_profile(profile_id));
create policy "fotos próprias" on public.profile_photos for all to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- Username automático no cadastro (a partir do nome/e-mail) + avatar do Google/Apple
create or replace function private.unique_username(p_base text)
returns text language plpgsql security definer set search_path = '' as $$
declare base text; candidate text; i int := 0;
begin
  base := regexp_replace(lower(extensions.unaccent(coalesce(p_base, ''))), '[^a-z0-9]+', '', 'g');
  if char_length(base) < 3 then base := 'atleta'; end if;
  base := left(base, 18);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    i := i + 1;
    candidate := base || (floor(random() * 9000) + 1000)::int::text;
    exit when i > 20;
  end loop;
  return candidate;
end; $$;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare nm text;
begin
  nm := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), '');
  insert into public.profiles (id, full_name, avatar_url, username)
  values (new.id, nm,
          coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
          private.unique_username(coalesce(nullif(split_part(nm, ' ', 1), ''), split_part(new.email, '@', 1))))
  on conflict (id) do nothing;
  return new;
end; $$;

-- Preenche username de quem já existe
update public.profiles p set username = private.unique_username(coalesce(nullif(split_part(p.full_name, ' ', 1), ''), 'atleta'))
where username is null;

-- Disponibilidade validada
alter table public.profiles
  add constraint profiles_days_check check (preferred_days <@ array[0,1,2,3,4,5,6]::smallint[]),
  add constraint profiles_periods_check check (preferred_periods <@ array['manha','tarde','noite']::text[]);

-- Estatísticas do atleta (estilo "resumo do ano")
create or replace function public.get_profile_stats(p_user uuid)
returns json language sql stable security definer set search_path = '' as $$
  select case when not private.can_view_profile(p_user) then null else json_build_object(
    'groups', (select count(*) from public.group_members where user_id = p_user and status = 'active'),
    'checkins_total', (select count(*) from public.event_attendees where user_id = p_user and checked_in_at is not null),
    'checkins_year', (select count(*) from public.event_attendees a join public.events e on e.id = a.event_id
                       where a.user_id = p_user and a.checked_in_at is not null
                         and date_trunc('year', e.starts_at) = date_trunc('year', now())),
    'events_going', (select count(*) from public.event_attendees a join public.events e on e.id = a.event_id
                      where a.user_id = p_user and a.status = 'going' and e.starts_at < now() and not e.cancelled),
    'groups_created', (select count(*) from public.groups where owner_id = p_user),
    'sports', (select count(*) from public.profile_sports where profile_id = p_user),
    'records', (select count(*) from public.personal_records where profile_id = p_user),
    'week_streak', (
      with weeks as (
        select distinct date_trunc('week', e.starts_at) w
        from public.event_attendees a join public.events e on e.id = a.event_id
        where a.user_id = p_user and not e.cancelled and e.starts_at < now()
          and (a.checked_in_at is not null or a.status = 'going')
      ), st as (
        select case when exists (select 1 from weeks where w = date_trunc('week', now()))
                    then date_trunc('week', now()) else date_trunc('week', now()) - interval '1 week' end s
      ), numbered as (
        select w, row_number() over (order by w desc) rn from weeks, st where w <= st.s
      )
      select count(*) from numbered, st where numbered.w = st.s - ((numbered.rn - 1) * interval '1 week')
    ),
    'member_since', (select created_at from public.profiles where id = p_user)
  ) end;
$$;

-- Correção: auth.uid() nulo (visitante) não pode deixar o resultado nulo
create or replace function private.can_view_profile(p_profile uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(p_profile = (select auth.uid()), false)
      or exists (select 1 from public.profiles p where p.id = p_profile and p.visibility = 'public')
      or exists (
        select 1 from public.group_members a
        join public.group_members b on b.group_id = a.group_id
        where a.user_id = p_profile and a.status = 'active'
          and b.user_id = (select auth.uid()) and b.status = 'active'
      );
$$;
