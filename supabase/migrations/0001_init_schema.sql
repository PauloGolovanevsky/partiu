-- Partiu: schema inicial
create extension if not exists postgis with schema extensions;
create extension if not exists unaccent with schema extensions;

create schema if not exists private;

-- ============ ENUMS ============
create type public.skill_level as enum ('todos','iniciante','intermediario','avancado');
create type public.member_role as enum ('owner','admin','member');
create type public.member_status as enum ('active','pending');
create type public.join_policy as enum ('open','approval');
create type public.rsvp_status as enum ('going','maybe','not_going');

-- ============ SPORTS ============
create table public.sports (
  id smallint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  emoji text not null default '🏅',
  featured boolean not null default false,
  sort_order int not null default 100
);

-- ============ PROFILES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  bio text,
  city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profile_sports (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  sport_id smallint not null references public.sports(id) on delete cascade,
  level public.skill_level not null default 'todos',
  primary key (profile_id, sport_id)
);

-- ============ GROUPS ============
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  name text not null check (char_length(name) between 3 and 80),
  description text not null default '' check (char_length(description) <= 4000),
  sport_id smallint not null references public.sports(id),
  level public.skill_level not null default 'todos',
  city text not null,
  state text,
  neighborhood text,
  meeting_point text,
  location extensions.geography(Point, 4326),
  timezone text not null default 'America/Sao_Paulo',
  beginner_friendly boolean not null default true,
  women_only boolean not null default false,
  is_free boolean not null default true,
  price_info text,
  pace_info text,
  whatsapp_url text,
  instagram text,
  cover_url text,
  join_policy public.join_policy not null default 'open',
  is_public boolean not null default true,
  owner_id uuid references public.profiles(id) on delete set null,
  is_claimed boolean not null default true,
  verified boolean not null default false,
  is_demo boolean not null default false,
  member_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index groups_location_idx on public.groups using gist (location);
create index groups_sport_idx on public.groups (sport_id);
create index groups_owner_idx on public.groups (owner_id);
create index groups_city_idx on public.groups (lower(city));

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null default 'member',
  status public.member_status not null default 'active',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

create table public.group_schedules (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = domingo
  start_time time not null,
  duration_min int not null default 60 check (duration_min between 10 and 1440),
  title text not null default 'Treino',
  meeting_point text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index group_schedules_group_idx on public.group_schedules (group_id);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  schedule_id uuid references public.group_schedules(id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  meeting_point text,
  location extensions.geography(Point, 4326),
  capacity int check (capacity is null or capacity > 0),
  cancelled boolean not null default false,
  going_count int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (schedule_id, starts_at)
);
create index events_group_starts_idx on public.events (group_id, starts_at);
create index events_starts_idx on public.events (starts_at);

create table public.event_attendees (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.rsvp_status not null default 'going',
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_attendees_user_idx on public.event_attendees (user_id);

create table public.messages (
  id bigint generated always as identity primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_group_created_idx on public.messages (group_id, created_at desc);

create table public.group_claims (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 1000),
  created_at timestamptz not null default now()
);
