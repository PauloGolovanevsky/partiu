import { z } from 'zod';
import { getTrainingHours, type DB, type Sport } from './api';
import type { IconName } from './icons';
import type { Enums, Tables } from './database.types';

export type FullProfile = Tables<'profiles'>;
export type ProfilePrompt = Tables<'profile_prompts'>;
export type PersonalRecord = Tables<'personal_records'>;
export type ProfilePhoto = Tables<'profile_photos'>;
export type RecordKind = Enums<'record_kind'>;
export type ProfileSportDetail = Tables<'profile_sports'> & { sport: Sport | null };

export type ProfileStats = {
  groups: number;
  checkins_total: number;
  checkins_year: number;
  events_going: number;
  groups_created: number;
  sports: number;
  records: number;
  week_streak: number;
  member_since: string | null;
};

// ---------- Perguntas do perfil (inspiradas nos "prompts" de apps sociais) ----------
export const PROFILE_PROMPTS: { key: string; label: string; placeholder: string }[] = [
  { key: 'treino_favorito', label: 'Meu treino favorito é…', placeholder: 'Longão de domingo com sol nascendo' },
  { key: 'pos_treino', label: 'Depois do treino você me encontra…', placeholder: 'Na padaria, pedindo pão na chapa' },
  { key: 'playlist', label: 'Na minha playlist de treino toca…', placeholder: 'Funk pra subida, MPB pra volta' },
  { key: 'procuro_turma', label: 'Procuro uma turma que…', placeholder: 'Treine cedo e não deixe ninguém pra trás' },
  { key: 'perrengue', label: 'Meu maior perrengue no esporte foi…', placeholder: 'Pneu furado a 40 km de casa, sem câmara' },
  { key: 'ensinou', label: 'O esporte me ensinou…', placeholder: 'Que constância vence intensidade' },
  { key: 'sonho', label: 'Um dia ainda vou…', placeholder: 'Correr a Maratona de Berlim' },
  { key: 'superpoder', label: 'Meu superpoder no grupo é…', placeholder: 'Puxar o ritmo nos últimos 2 km' },
  { key: 'lugar', label: 'O lugar mais bonito onde já treinei…', placeholder: 'Serra do Rio do Rastro, de bike' },
  { key: 'motivo', label: 'Comecei a treinar porque…', placeholder: 'Precisava de um tempo só meu' },
];

export const promptLabel = (key: string) => PROFILE_PROMPTS.find((p) => p.key === key)?.label ?? key;

// ---------- Modelos de recordes por modalidade ----------
export type RecordTemplate = { title: string; kind: RecordKind; meters?: number };
export const RECORD_TEMPLATES: Record<string, RecordTemplate[]> = {
  corrida: [
    { title: '5 km', kind: 'time', meters: 5000 },
    { title: '10 km', kind: 'time', meters: 10000 },
    { title: 'Meia maratona', kind: 'time', meters: 21097 },
    { title: 'Maratona', kind: 'time', meters: 42195 },
    { title: 'Maior distância', kind: 'distance' },
  ],
  ciclismo: [
    { title: 'Maior pedal', kind: 'distance' },
    { title: 'Maior altimetria', kind: 'elevation' },
    { title: '40 km contra o relógio', kind: 'time', meters: 40000 },
  ],
  'mountain-bike': [
    { title: 'Maior trilha', kind: 'distance' },
    { title: 'Maior altimetria', kind: 'elevation' },
  ],
  natacao: [
    { title: '1.500 m', kind: 'time', meters: 1500 },
    { title: 'Maior distância', kind: 'distance' },
  ],
  'aguas-abertas': [{ title: 'Maior travessia', kind: 'distance' }],
  triathlon: [
    { title: 'Sprint', kind: 'time' },
    { title: 'Olímpico', kind: 'time' },
    { title: 'Ironman 70.3', kind: 'time' },
    { title: 'Ironman', kind: 'time' },
  ],
  trilha: [
    { title: 'Maior trilha', kind: 'distance' },
    { title: 'Pico mais alto', kind: 'elevation' },
  ],
};
export const GENERIC_RECORDS: RecordTemplate[] = [
  { title: 'Conquista', kind: 'milestone' },
  { title: 'Melhor tempo', kind: 'time' },
  { title: 'Maior distância', kind: 'distance' },
];

export const PERIODS = [
  { key: 'manha', label: 'Manhã' },
  { key: 'tarde', label: 'Tarde' },
  { key: 'noite', label: 'Noite' },
] as const;

// ---------- Formatação ----------
export function formatDuration(totalSeconds: number | null | undefined): string {
  if (!totalSeconds) return '';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}

/** "1:45:30" | "45:30" | "45" (minutos) → segundos */
export function parseDuration(input: string): number | null {
  const parts = input.trim().split(':').map((p) => p.trim());
  if (parts.some((p) => !/^\d+$/.test(p))) return null;
  const n = parts.map(Number);
  let secs = 0;
  if (n.length === 3) secs = n[0] * 3600 + n[1] * 60 + n[2];
  else if (n.length === 2) secs = n[0] * 60 + n[1];
  else if (n.length === 1) secs = n[0] * 60;
  else return null;
  return secs > 0 ? secs : null;
}

export function formatMeters(m: number | null | undefined, kind: RecordKind = 'distance'): string {
  if (!m) return '';
  if (kind === 'elevation') return `${m.toLocaleString('pt-BR')} m`;
  if (m < 1000) return `${m} m`;
  return `${(m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
}

export function formatRecordValue(r: Pick<PersonalRecord, 'kind' | 'value_seconds' | 'value_meters'>): string {
  if (r.kind === 'time') return formatDuration(r.value_seconds);
  if (r.kind === 'distance' || r.kind === 'elevation') return formatMeters(r.value_meters, r.kind);
  return '';
}

/** Ritmo médio (min/km) quando o recorde é de tempo numa distância conhecida. */
export function paceFor(title: string, seconds: number | null): string {
  if (!seconds) return '';
  const all = [...Object.values(RECORD_TEMPLATES).flat()];
  const t = all.find((x) => x.title === title && x.meters && x.kind === 'time');
  if (!t?.meters || t.meters < 1000) return '';
  const secPerKm = seconds / (t.meters / 1000);
  return `${formatDuration(Math.round(secPerKm))}/km`;
}

// ---------- Conquistas automáticas ----------
export type Badge = { key: string; icon: IconName; title: string; description: string; earned: boolean };

export function computeBadges(s: ProfileStats | null): Badge[] {
  const st = s ?? { groups: 0, checkins_total: 0, checkins_year: 0, events_going: 0, groups_created: 0, sports: 0, records: 0, week_streak: 0, member_since: null };
  const treinos = Math.max(st.checkins_total, st.events_going);
  return [
    { key: 'primeiro', icon: 'sneaker', title: 'Primeiro treino', description: 'Participou do primeiro encontro', earned: treinos >= 1 },
    { key: 'dez', icon: 'medal', title: '10 treinos', description: 'Dez encontros em grupo', earned: treinos >= 10 },
    { key: 'cinquenta', icon: 'trophy', title: '50 treinos', description: 'Cinquenta encontros em grupo', earned: treinos >= 50 },
    { key: 'sequencia', icon: 'fire', title: '4 semanas seguidas', description: 'Treinou em grupo 4 semanas sem parar', earned: st.week_streak >= 4 },
    { key: 'multi', icon: 'target', title: 'Multiesportista', description: 'Pratica 3 modalidades ou mais', earned: st.sports >= 3 },
    { key: 'turma', icon: 'handshake', title: 'Da turma', description: 'Faz parte de 3 grupos', earned: st.groups >= 3 },
    { key: 'organizador', icon: 'megaphone', title: 'Organizador', description: 'Criou um grupo', earned: st.groups_created >= 1 },
    { key: 'recorde', icon: 'timer', title: 'Recordista', description: 'Registrou um recorde pessoal', earned: st.records >= 1 },
  ];
}

// ---------- Força do perfil ----------
export function profileCompleteness(p: FullProfile | null, extra: { sports: number; prompts: number; photos: number; records: number }) {
  if (!p) return { score: 0, missing: [] as string[] };
  const checks: [boolean, string][] = [
    [!!p.avatar_url, 'Foto de perfil'],
    [!!p.cover_url, 'Foto de capa'],
    [!!p.tagline, 'Seu lema'],
    [!!p.city, 'Cidade'],
    [extra.sports > 0, 'Esportes que pratica'],
    [extra.prompts > 0, 'Uma pergunta respondida'],
    [extra.records > 0, 'Um recorde ou conquista'],
    [extra.photos > 0, 'Fotos na galeria'],
    [p.preferred_days.length > 0, 'Dias em que treina'],
    [!!p.current_goal, 'Sua meta atual'],
  ];
  const done = checks.filter(([ok]) => ok).length;
  return { score: Math.round((done / checks.length) * 100), missing: checks.filter(([ok]) => !ok).map(([, l]) => l) };
}

// ---------- Validação ----------
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,24}$/, 'Use de 3 a 24 caracteres: letras sem acento, números, ponto ou _');

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const fullProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Informe seu nome').max(80),
  username: usernameSchema,
  city: opt(80),
  bio: opt(500),
  tagline: opt(80),
  current_goal: opt(140),
  pronouns: opt(20),
  instagram: opt(60),
  strava_url: opt(200).refine((v) => !v || /^https:\/\/(www\.)?strava\.com\//.test(v), 'Cole o link do seu perfil no Strava'),
  avatar_url: opt(500),
  cover_url: opt(500),
  preferred_days: z.array(z.number().int().min(0).max(6)).default([]),
  preferred_periods: z.array(z.enum(['manha', 'tarde', 'noite'])).default([]),
  visibility: z.enum(['public', 'groups']).default('public'),
});
export type FullProfileInput = z.input<typeof fullProfileSchema>;

export const recordSchema = z.object({
  sport_id: z.number().int().positive().nullable().optional(),
  kind: z.enum(['time', 'distance', 'elevation', 'milestone']),
  title: z.string().trim().min(2, 'Dê um nome ao recorde').max(80),
  value_seconds: z.number().int().positive().nullable().optional(),
  value_meters: z.number().int().positive().nullable().optional(),
  event_name: opt(120),
  achieved_on: opt(10),
  proof_url: opt(500).refine((v) => !v || v.startsWith('https://'), 'O link precisa começar com https://'),
  featured: z.boolean().default(false),
});
export type RecordInput = z.input<typeof recordSchema>;

// ---------- API ----------
function ok<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message.includes('duplicate key') && res.error.message.includes('username') ? 'Esse @ já está em uso' : res.error.message);
  return res.data as T;
}

export async function getProfileByUsername(sb: DB, username: string): Promise<FullProfile | null> {
  return ok(await sb.from('profiles').select('*').eq('username', username.toLowerCase()).maybeSingle());
}

export async function getProfileById(sb: DB, id: string): Promise<FullProfile | null> {
  return ok(await sb.from('profiles').select('*').eq('id', id).maybeSingle());
}

export async function isUsernameAvailable(sb: DB, username: string, myId?: string): Promise<boolean> {
  const { data } = await sb.from('profiles').select('id').eq('username', username.toLowerCase()).maybeSingle();
  return !data || data.id === myId;
}

export type AthleteProfile = {
  profile: FullProfile;
  sports: ProfileSportDetail[];
  prompts: ProfilePrompt[];
  records: (PersonalRecord & { sport: Pick<Sport, 'name' | 'slug'> | null })[];
  photos: ProfilePhoto[];
  stats: ProfileStats | null;
  groups: { id: string; slug: string; name: string; sport: { slug: string } | null }[];
  /** horas dos treinos feitos; vazio quando o perfil é restrito */
  hours: number[];
};

/** Tudo o que a tela de perfil precisa, numa chamada. */
export async function getAthleteProfile(sb: DB, profile: FullProfile): Promise<AthleteProfile> {
  const id = profile.id;
  const [sports, prompts, records, photos, stats, groups, hours] = await Promise.all([
    sb.from('profile_sports').select('*, sport:sports(*)').eq('profile_id', id),
    sb.from('profile_prompts').select('*').eq('profile_id', id).order('sort'),
    sb.from('personal_records').select('*, sport:sports(name, slug)').eq('profile_id', id).order('featured', { ascending: false }).order('achieved_on', { ascending: false, nullsFirst: false }),
    sb.from('profile_photos').select('*').eq('profile_id', id).order('sort').order('created_at', { ascending: false }),
    sb.rpc('get_profile_stats', { p_user: id }),
    sb.from('group_members').select('group:groups(id, slug, name, is_public, sport:sports(slug))').eq('user_id', id).eq('status', 'active'),
    getTrainingHours(sb, id).catch(() => [] as number[]),
  ]);
  const sp = ((sports.data ?? []) as unknown as ProfileSportDetail[]).sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  return {
    profile,
    sports: sp,
    prompts: prompts.data ?? [],
    records: (records.data ?? []) as unknown as AthleteProfile['records'],
    photos: photos.data ?? [],
    hours: stats.data ? hours : [],
    stats: (stats.data as unknown as ProfileStats) ?? null,
    groups: ((groups.data ?? []) as unknown as { group: AthleteProfile['groups'][number] & { is_public: boolean } | null }[])
      .map((g) => g.group)
      .filter((g): g is AthleteProfile['groups'][number] & { is_public: boolean } => !!g && g.is_public),
  };
}

export async function saveFullProfile(sb: DB, userId: string, input: FullProfileInput): Promise<FullProfile> {
  const data = fullProfileSchema.parse(input);
  return ok(await sb.from('profiles').update(data).eq('id', userId).select('*').single());
}

export async function setOnboarded(sb: DB, userId: string): Promise<void> {
  ok(await sb.from('profiles').update({ onboarded: true }).eq('id', userId));
}

export type SportPick = { sport_id: number; level: Enums<'skill_level'>; since_year?: number | null; is_primary?: boolean };
export async function saveProfileSports(sb: DB, userId: string, picks: SportPick[]): Promise<void> {
  ok(await sb.from('profile_sports').delete().eq('profile_id', userId));
  if (picks.length)
    ok(
      await sb.from('profile_sports').insert(
        picks.map((p, i) => ({
          profile_id: userId,
          sport_id: p.sport_id,
          level: p.level,
          since_year: p.since_year ?? null,
          is_primary: p.is_primary ?? i === 0,
        })),
      ),
    );
}

export async function savePrompts(sb: DB, userId: string, items: { prompt_key: string; answer: string }[]): Promise<void> {
  const clean = items.filter((i) => i.answer.trim()).slice(0, 3);
  ok(await sb.from('profile_prompts').delete().eq('profile_id', userId));
  if (clean.length)
    ok(await sb.from('profile_prompts').insert(clean.map((c, i) => ({ profile_id: userId, prompt_key: c.prompt_key, answer: c.answer.trim().slice(0, 240), sort: i }))));
}

export async function addRecord(sb: DB, userId: string, input: RecordInput): Promise<PersonalRecord> {
  const d = recordSchema.parse(input);
  if (d.kind === 'time' && !d.value_seconds) throw new Error('Informe o tempo, ex.: 52:30 ou 1:45:00');
  if ((d.kind === 'distance' || d.kind === 'elevation') && !d.value_meters) throw new Error('Informe o valor');
  return ok(await sb.from('personal_records').insert({ ...d, profile_id: userId }).select('*').single());
}

export async function deleteRecord(sb: DB, id: string): Promise<void> {
  ok(await sb.from('personal_records').delete().eq('id', id));
}

export async function addPhoto(sb: DB, userId: string, url: string, caption?: string): Promise<ProfilePhoto> {
  return ok(await sb.from('profile_photos').insert({ profile_id: userId, url, caption: caption?.trim() || null }).select('*').single());
}

export async function deletePhoto(sb: DB, id: string): Promise<void> {
  ok(await sb.from('profile_photos').delete().eq('id', id));
}
