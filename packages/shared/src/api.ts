import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { Database, Enums, Tables } from './database.types';
import {
  eventSchema,
  groupSchema,
  profileSchema,
  scheduleSchema,
  type EventInput,
  type GroupInput,
  type ProfileInput,
  type ScheduleInput,
  whatsappSchema,
} from './validation';
import { hourOf } from './format';

export type DB = SupabaseClient<Database>;
export type Sport = Tables<'sports'>;
export type Group = Tables<'groups'>;
export type Profile = Tables<'profiles'>;
export type GroupEvent = Tables<'events'>;
export type Schedule = Tables<'group_schedules'>;
export type Message = Tables<'messages'>;
export type GroupSearchResult = Database['public']['Functions']['search_groups']['Returns'][number];
export type RsvpStatus = Enums<'rsvp_status'>;

export type GroupWithSport = Group & { sport: Sport | null; owner: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null };
export type MemberWithProfile = Tables<'group_members'> & { profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'city' | 'username'> | null };
export type MessageWithAuthor = Message & { author: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'username'> | null };
export type EventWithGroup = GroupEvent & { group: Pick<Group, 'id' | 'name' | 'slug'> & { sport: Pick<Sport, 'slug' | 'name'> | null } | null };

export interface SearchFilters {
  lat?: number | null;
  lng?: number | null;
  radiusKm?: number;
  sport?: string | null;
  level?: Enums<'skill_level'> | null;
  beginner?: boolean;
  womenOnly?: boolean;
  free?: boolean;
  weekday?: number | null;
  query?: string | null;
  limit?: number;
  offset?: number;
}

/** Lança um Error com mensagem amigável quando o Supabase retorna erro. */
function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(friendlyError(res.error.message));
  return res.data as T;
}

export function friendlyError(msg: string): string {
  if (/Failed to fetch|Network request failed|NetworkError/i.test(msg)) return 'Sem conexão com o servidor. Verifique sua internet e tente de novo.';
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(msg)) return 'Confirme seu e-mail antes de entrar.';
  if (/User already registered/i.test(msg)) return 'Este e-mail já está cadastrado.';
  if (/Password should be at least/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/row-level security/i.test(msg)) return 'Você não tem permissão para isso.';
  if (/duplicate key/i.test(msg)) return 'Isso já foi feito.';
  return msg;
}

// ---------- Modalidades ----------
export async function listSports(sb: DB): Promise<Sport[]> {
  return unwrap(await sb.from('sports').select('*').order('sort_order').order('name'));
}

// ---------- Busca ----------
export async function searchGroups(sb: DB, f: SearchFilters = {}): Promise<GroupSearchResult[]> {
  const res = await sb.rpc('search_groups', {
    p_lat: f.lat ?? undefined,
    p_lng: f.lng ?? undefined,
    p_radius_km: f.radiusKm ?? 30,
    p_sport: f.sport || undefined,
    p_level: f.level || undefined,
    p_beginner: f.beginner || undefined,
    p_women_only: f.womenOnly || undefined,
    p_free: f.free || undefined,
    p_weekday: f.weekday ?? undefined,
    p_query: f.query?.trim() || undefined,
    p_limit: f.limit ?? 30,
    p_offset: f.offset ?? 0,
  });
  return unwrap(res) ?? [];
}

// ---------- Grupos ----------
const GROUP_SELECT = '*, sport:sports(*), owner:profiles!groups_owner_id_fkey(id, full_name, avatar_url)';

export async function getGroupBySlug(sb: DB, slug: string): Promise<GroupWithSport | null> {
  const res = await sb.from('groups').select(GROUP_SELECT).eq('slug', slug).maybeSingle();
  return unwrap(res) as unknown as GroupWithSport | null;
}

export async function getGroupById(sb: DB, id: string): Promise<GroupWithSport | null> {
  const res = await sb.from('groups').select(GROUP_SELECT).eq('id', id).maybeSingle();
  return unwrap(res) as unknown as GroupWithSport | null;
}

export async function createGroup(sb: DB, userId: string, input: GroupInput): Promise<Group> {
  const data = groupSchema.parse(input);
  const res = await sb
    .from('groups')
    .insert({ ...data, owner_id: userId })
    .select('*')
    .single();
  return unwrap(res);
}

export async function updateGroup(sb: DB, groupId: string, input: GroupInput): Promise<Group> {
  const data = groupSchema.parse(input);
  const res = await sb.from('groups').update(data).eq('id', groupId).select('*').single();
  return unwrap(res);
}

export async function deleteGroup(sb: DB, groupId: string): Promise<void> {
  unwrap(await sb.from('groups').delete().eq('id', groupId));
}

export async function getMyGroups(sb: DB, userId: string) {
  const res = await sb
    .from('group_members')
    .select('role, status, group:groups(id, slug, name, city, neighborhood, member_count, cover_url, sport:sports(slug, name))')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false });
  return unwrap(res) as unknown as {
    role: Enums<'member_role'>;
    status: Enums<'member_status'>;
    group: (Pick<Group, 'id' | 'slug' | 'name' | 'city' | 'neighborhood' | 'member_count' | 'cover_url'> & { sport: Pick<Sport, 'slug' | 'name'> | null }) | null;
  }[];
}

/** Link do WhatsApp: só membros conseguem ler (RLS). */
export async function getGroupWhatsapp(sb: DB, groupId: string): Promise<string | null> {
  const res = await sb.from('group_private').select('whatsapp_url').eq('group_id', groupId).maybeSingle();
  if (res.error) return null;
  return res.data?.whatsapp_url ?? null;
}

export async function setGroupWhatsapp(sb: DB, groupId: string, url: string | null | undefined): Promise<void> {
  const parsed = whatsappSchema.safeParse(url);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Link inválido');
  unwrap(await sb.from('group_private').upsert({ group_id: groupId, whatsapp_url: parsed.data }, { onConflict: 'group_id' }));
}

// ---------- Membros ----------
export async function getMembership(sb: DB, groupId: string, userId: string) {
  const res = await sb.from('group_members').select('*').eq('group_id', groupId).eq('user_id', userId).maybeSingle();
  return unwrap(res);
}

export async function getMembers(sb: DB, groupId: string): Promise<MemberWithProfile[]> {
  const res = await sb
    .from('group_members')
    .select('*, profile:profiles(id, full_name, avatar_url, city, username)')
    .eq('group_id', groupId)
    .order('role')
    .order('joined_at');
  return unwrap(res) as unknown as MemberWithProfile[];
}

export async function joinGroup(sb: DB, groupId: string): Promise<Enums<'member_status'>> {
  return unwrap(await sb.rpc('join_group', { p_group_id: groupId })) as Enums<'member_status'>;
}

export async function leaveGroup(sb: DB, groupId: string): Promise<void> {
  unwrap(await sb.rpc('leave_group', { p_group_id: groupId }));
}

export async function manageMember(sb: DB, groupId: string, userId: string, action: 'approve' | 'promote' | 'demote' | 'remove') {
  unwrap(await sb.rpc('manage_member', { p_group_id: groupId, p_user_id: userId, p_action: action }));
}

// ---------- Agenda recorrente ----------
export async function getSchedules(sb: DB, groupId: string): Promise<Schedule[]> {
  return unwrap(
    await sb.from('group_schedules').select('*').eq('group_id', groupId).eq('active', true).order('weekday').order('start_time'),
  );
}

export async function addSchedule(sb: DB, groupId: string, input: ScheduleInput): Promise<Schedule> {
  const data = scheduleSchema.parse(input);
  return unwrap(await sb.from('group_schedules').insert({ ...data, group_id: groupId }).select('*').single());
}

export async function removeSchedule(sb: DB, scheduleId: string): Promise<void> {
  unwrap(await sb.from('group_schedules').delete().eq('id', scheduleId));
}

// ---------- Encontros ----------
export async function getUpcomingEvents(sb: DB, groupId: string, limit = 10): Promise<GroupEvent[]> {
  return unwrap(
    await sb
      .from('events')
      .select('*')
      .eq('group_id', groupId)
      .gte('starts_at', new Date(Date.now() - 2 * 3600_000).toISOString())
      .order('starts_at')
      .limit(limit),
  );
}

export async function getEvent(sb: DB, eventId: string): Promise<EventWithGroup | null> {
  const res = await sb
    .from('events')
    .select('*, group:groups(id, name, slug, sport:sports(slug, name))')
    .eq('id', eventId)
    .maybeSingle();
  return unwrap(res) as unknown as EventWithGroup | null;
}

export async function createEvent(sb: DB, groupId: string, userId: string, input: EventInput): Promise<GroupEvent> {
  const data = eventSchema.parse(input);
  const starts = new Date(data.starts_at);
  if (Number.isNaN(starts.getTime())) throw new Error('Data inválida');
  const ends = new Date(starts.getTime() + data.duration_min * 60_000);
  return unwrap(
    await sb
      .from('events')
      .insert({
        group_id: groupId,
        created_by: userId,
        title: data.title,
        description: data.description,
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        meeting_point: data.meeting_point,
        capacity: data.capacity ?? null,
      })
      .select('*')
      .single(),
  );
}

export async function cancelEvent(sb: DB, eventId: string, cancelled = true): Promise<void> {
  unwrap(await sb.from('events').update({ cancelled }).eq('id', eventId));
}

export async function getMyRsvps(sb: DB, userId: string, eventIds: string[]): Promise<Record<string, RsvpStatus>> {
  if (eventIds.length === 0) return {};
  const rows = unwrap(
    await sb.from('event_attendees').select('event_id, status').eq('user_id', userId).in('event_id', eventIds),
  ) ?? [];
  return Object.fromEntries(rows.map((r) => [r.event_id, r.status]));
}

export async function setRsvp(sb: DB, eventId: string, userId: string, status: RsvpStatus | null): Promise<void> {
  if (status === null) {
    unwrap(await sb.from('event_attendees').delete().eq('event_id', eventId).eq('user_id', userId));
    return;
  }
  unwrap(await sb.from('event_attendees').upsert({ event_id: eventId, user_id: userId, status }, { onConflict: 'event_id,user_id' }));
}

export async function getAttendees(sb: DB, eventId: string) {
  const res = await sb
    .from('event_attendees')
    .select('status, checked_in_at, user_id, profile:profiles(id, full_name, avatar_url, username)')
    .eq('event_id', eventId)
    .order('created_at');
  return unwrap(res) as unknown as {
    status: RsvpStatus;
    checked_in_at: string | null;
    user_id: string;
    profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'username'> | null;
  }[];
}

export async function checkIn(sb: DB, eventId: string, userId: string, present: boolean): Promise<void> {
  unwrap(
    await sb
      .from('event_attendees')
      .update({ checked_in_at: present ? new Date().toISOString() : null })
      .eq('event_id', eventId)
      .eq('user_id', userId),
  );
}

export async function getMyUpcomingEvents(sb: DB, userId: string, limit = 20) {
  const res = await sb
    .from('event_attendees')
    .select('status, event:events!inner(*, group:groups(id, name, slug, sport:sports(slug, name)))')
    .eq('user_id', userId)
    .in('status', ['going', 'maybe'])
    .gte('event.starts_at', new Date(Date.now() - 2 * 3600_000).toISOString())
    .limit(limit);
  const rows = unwrap(res) as unknown as { status: RsvpStatus; event: EventWithGroup }[];
  return rows.filter((r) => r.event).sort((a, b) => a.event.starts_at.localeCompare(b.event.starts_at));
}

// ---------- Chat ----------
export async function getMessages(sb: DB, groupId: string, limit = 50): Promise<MessageWithAuthor[]> {
  const res = await sb
    .from('messages')
    .select('*, author:profiles(id, full_name, avatar_url, username)')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (unwrap(res) as unknown as MessageWithAuthor[]).reverse();
}

export async function sendMessage(sb: DB, groupId: string, userId: string, body: string): Promise<void> {
  const text = body.trim();
  if (!text) return;
  unwrap(await sb.from('messages').insert({ group_id: groupId, user_id: userId, body: text.slice(0, 2000) }));
}

export function subscribeMessages(sb: DB, groupId: string, onInsert: (m: Message) => void): RealtimeChannel {
  return sb
    .channel(`messages:${groupId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `group_id=eq.${groupId}` }, (payload) =>
      onInsert(payload.new as Message),
    )
    .subscribe();
}

// ---------- Perfil ----------
export async function getProfile(sb: DB, userId: string): Promise<Profile | null> {
  return unwrap(await sb.from('profiles').select('*').eq('id', userId).maybeSingle());
}

export async function updateProfile(sb: DB, userId: string, input: ProfileInput): Promise<Profile> {
  const data = profileSchema.parse(input);
  return unwrap(await sb.from('profiles').update(data).eq('id', userId).select('*').single());
}

export async function getProfileSports(sb: DB, userId: string): Promise<number[]> {
  const rows = unwrap(await sb.from('profile_sports').select('sport_id').eq('profile_id', userId)) ?? [];
  return rows.map((r) => r.sport_id);
}

export async function setProfileSports(sb: DB, userId: string, sportIds: number[]): Promise<void> {
  unwrap(await sb.from('profile_sports').delete().eq('profile_id', userId));
  if (sportIds.length) {
    unwrap(await sb.from('profile_sports').insert(sportIds.map((sport_id) => ({ profile_id: userId, sport_id }))));
  }
}

// ---------- Confiança ----------
export async function claimGroup(sb: DB, groupId: string, userId: string, message: string): Promise<void> {
  unwrap(await sb.from('group_claims').insert({ group_id: groupId, user_id: userId, message: message.trim() || null }));
}

export async function reportGroup(sb: DB, groupId: string, userId: string, reason: string): Promise<void> {
  unwrap(await sb.from('reports').insert({ group_id: groupId, reporter_id: userId, reason: reason.trim() }));
}

// ---------- Mídia ----------
export async function uploadMedia(
  sb: DB,
  userId: string,
  file: Blob | ArrayBuffer,
  contentType: string,
  folder: 'avatars' | 'covers' | 'gallery',
): Promise<string> {
  const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const path = `${userId}/${folder}/${Date.now()}.${ext}`;
  unwrap(await sb.storage.from('media').upload(path, file, { contentType, upsert: false }));
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}

// ---------- Início ----------
/** Encontros dos próximos dias em todos os grupos de que a pessoa participa, com a confirmação dela. */
export async function getHomeFeed(sb: DB, userId: string, days = 7) {
  const { data: mem } = await sb.from('group_members').select('group_id').eq('user_id', userId).eq('status', 'active');
  const ids = (mem ?? []).map((m) => m.group_id);
  if (!ids.length) return [] as (EventWithGroup & { my_status: RsvpStatus | null })[];
  const now = new Date();
  const until = new Date(now.getTime() + days * 86_400_000);
  const events = unwrap(
    await sb
      .from('events')
      .select('*, group:groups(id, name, slug, sport:sports(slug, name))')
      .in('group_id', ids)
      .eq('cancelled', false)
      .gte('starts_at', new Date(now.getTime() - 3600_000).toISOString())
      .lte('starts_at', until.toISOString())
      .order('starts_at')
      .limit(40),
  ) as unknown as EventWithGroup[];
  const mine = await getMyRsvps(sb, userId, events.map((e) => e.id));
  return events.map((e) => ({ ...e, my_status: mine[e.id] ?? null }));
}

/** Dias (0 = domingo) desta semana em que a pessoa treinou ou tem treino confirmado. */
export async function getWeekActivity(sb: DB, userId: string): Promise<number[]> {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // segunda-feira
  const end = new Date(start.getTime() + 7 * 86_400_000);
  const res = await sb
    .from('event_attendees')
    .select('status, checked_in_at, event:events!inner(starts_at, cancelled)')
    .eq('user_id', userId)
    .eq('status', 'going')
    .gte('event.starts_at', start.toISOString())
    .lt('event.starts_at', end.toISOString());
  const rows = (res.data ?? []) as unknown as { event: { starts_at: string; cancelled: boolean } }[];
  return [...new Set(rows.filter((r) => !r.event.cancelled).map((r) => new Date(r.event.starts_at).getDay()))];
}

/** Horas (decimais) dos treinos que a pessoa já fez com grupos, para o gráfico do perfil. */
export async function getTrainingHours(sb: DB, userId: string): Promise<number[]> {
  const res = await sb
    .from('event_attendees')
    .select('event:events!inner(starts_at, cancelled)')
    .eq('user_id', userId)
    .eq('status', 'going')
    .eq('event.cancelled', false)
    .lte('event.starts_at', new Date().toISOString())
    .limit(1000);
  const rows = unwrap(res) as unknown as { event: { starts_at: string } }[];
  return rows.map((r) => hourOf(r.event.starts_at));
}

export type SocialProvider = 'google' | 'apple';

/** Métodos de login social ativados no painel do Supabase. Os botões seguem esta lista. */
export async function getSocialProviders(url: string, key: string): Promise<Record<SocialProvider, boolean>> {
  const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (!res.ok) throw new Error('Não foi possível consultar os métodos de login.');
  const { external } = (await res.json()) as { external?: Partial<Record<SocialProvider, boolean>> };
  return { google: !!external?.google, apple: !!external?.apple };
}
