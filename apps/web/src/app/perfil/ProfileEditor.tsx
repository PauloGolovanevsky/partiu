'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  GENERIC_RECORDS,
  LEVEL_LABELS,
  PERIODS,
  PROFILE_PROMPTS,
  RECORD_TEMPLATES,
  WEEKDAYS_SHORT,
  addPhoto,
  addRecord,
  deletePhoto,
  deleteRecord,
  firstError,
  formatRecordValue,
  fullProfileSchema,
  isUsernameAvailable,
  parseDuration,
  profileCompleteness,
  saveFullProfile,
  saveProfileSports,
  savePrompts,
  setOnboarded,
  uploadMedia,
  type AthleteProfile,
  type FullProfileInput,
  type RecordKind,
  type Sport,
  type SportPick,
} from '@partiu/shared';
import { SportIcon } from '@/components/Icon';
import { supabaseBrowser } from '@/lib/supabase';
import { Avatar, ErrorText } from '@/components/ui';

type Period = 'manha' | 'tarde' | 'noite';
const LEVELS = ['iniciante', 'intermediario', 'avancado'] as const;

export function ProfileEditor({ athlete, sports, email }: { athlete: AthleteProfile; sports: Sport[]; email: string }) {
  const router = useRouter();
  const sb = supabaseBrowser();
  const p = athlete.profile;
  const [f, setF] = useState<FullProfileInput>({
    full_name: p.full_name,
    username: p.username ?? '',
    city: p.city,
    bio: p.bio,
    tagline: p.tagline,
    current_goal: p.current_goal,
    pronouns: p.pronouns,
    instagram: p.instagram,
    strava_url: p.strava_url,
    avatar_url: p.avatar_url,
    cover_url: p.cover_url,
    preferred_days: p.preferred_days,
    preferred_periods: p.preferred_periods as Period[],
    visibility: p.visibility,
  });
  const [picks, setPicks] = useState<SportPick[]>(
    athlete.sports.map((s) => ({ sport_id: s.sport_id, level: s.level, since_year: s.since_year, is_primary: s.is_primary })),
  );
  const [prompts, setPrompts] = useState(athlete.prompts.map((q) => ({ prompt_key: q.prompt_key, answer: q.answer })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const set = <K extends keyof FullProfileInput>(k: K, v: FullProfileInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const completeness = profileCompleteness(p, {
    sports: athlete.sports.length,
    prompts: athlete.prompts.length,
    photos: athlete.photos.length,
    records: athlete.records.length,
  });

  async function upload(file: File | undefined, folder: 'avatars' | 'covers' | 'gallery') {
    if (!file) return null;
    if (file.size > 5 * 1024 * 1024) {
      setError('A imagem precisa ter até 5 MB.');
      return null;
    }
    return uploadMedia(sb, p.id, file, file.type, folder);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    const parsed = fullProfileSchema.safeParse(f);
    if (!parsed.success) return setError(firstError(parsed.error));
    if (!(await isUsernameAvailable(sb, parsed.data.username, p.id))) return setError('Esse @ já está em uso.');
    setBusy(true);
    try {
      await saveFullProfile(sb, p.id, f);
      await saveProfileSports(sb, p.id, picks.map((x, i) => ({ ...x, is_primary: i === 0 })));
      await savePrompts(sb, p.id, prompts);
      if (!p.onboarded) await setOnboarded(sb, p.id);
      setOk('Perfil salvo.');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const used = new Set(prompts.map((x) => x.prompt_key));

  return (
    <div className="mt-6 flex flex-col gap-8">
      {completeness.score < 100 && (
        <div className="panel p-5">
          <p className="font-semibold">Seu perfil está {completeness.score}% completo</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-linha" role="progressbar" aria-valuenow={completeness.score} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-acao" style={{ width: `${completeness.score}%` }} />
          </div>
          <p className="mt-2 text-sm text-apoio">Falta: {completeness.missing.join(', ').toLowerCase()}.</p>
        </div>
      )}

      <form onSubmit={save} className="flex flex-col gap-8">
        <fieldset className="panel flex flex-col gap-5 p-6">
          <legend className="sr-only">Fotos</legend>
          <h2 className="text-3xl">Fotos</h2>
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex cursor-pointer flex-col items-center gap-2">
              <Avatar name={f.full_name} url={f.avatar_url} size={88} />
              <span className="text-sm link">Trocar foto</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={async (e) => set('avatar_url', (await upload(e.target.files?.[0], 'avatars').catch((er) => (setError(er.message), null))) ?? f.avatar_url)}
              />
            </label>
            <label className="flex flex-1 cursor-pointer flex-col gap-2">
              <span className="block h-24 overflow-hidden rounded-xl bg-fundo">
                {f.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.cover_url} alt="" className="h-full w-full object-cover" />
                )}
              </span>
              <span className="text-sm link">Trocar capa</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={async (e) => set('cover_url', (await upload(e.target.files?.[0], 'covers').catch((er) => (setError(er.message), null))) ?? f.cover_url)}
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="panel grid gap-5 p-6 sm:grid-cols-2">
          <legend className="sr-only">Quem é você</legend>
          <h2 className="text-3xl sm:col-span-2">Quem é você</h2>
          <p className="text-sm text-apoio sm:col-span-2">{email}</p>
          <label className="field">
            <span>Nome</span>
            <input className="input" value={f.full_name} onChange={(e) => set('full_name', e.target.value)} required />
          </label>
          <label className="field">
            <span>@ de usuário</span>
            <input className="input" value={f.username} onChange={(e) => set('username', e.target.value.toLowerCase().replace(/\s/g, ''))} />
          </label>
          <label className="field sm:col-span-2">
            <span>Lema</span>
            <input className="input" maxLength={80} value={f.tagline ?? ''} onChange={(e) => set('tagline', e.target.value)} placeholder="Ex.: Nenhum treino é perdido" />
          </label>
          <label className="field sm:col-span-2">
            <span>Sobre você</span>
            <textarea className="input min-h-24" maxLength={500} value={f.bio ?? ''} onChange={(e) => set('bio', e.target.value)} />
          </label>
          <label className="field">
            <span>Cidade</span>
            <input className="input" value={f.city ?? ''} onChange={(e) => set('city', e.target.value)} />
          </label>
          <label className="field">
            <span>Pronomes</span>
            <input className="input" maxLength={20} value={f.pronouns ?? ''} onChange={(e) => set('pronouns', e.target.value)} placeholder="ela/dela" />
          </label>
          <label className="field sm:col-span-2">
            <span>Meta atual</span>
            <input className="input" maxLength={140} value={f.current_goal ?? ''} onChange={(e) => set('current_goal', e.target.value)} placeholder="Ex.: Correr meus primeiros 10 km até março" />
          </label>
        </fieldset>

        <fieldset className="panel flex flex-col gap-4 p-6">
          <legend className="sr-only">Esportes</legend>
          <h2 className="text-3xl">Esportes</h2>
          <p className="text-sm text-apoio">O primeiro da lista é o principal.</p>
          <div className="flex flex-wrap gap-2">
            {sports.map((s) => {
              const on = picks.some((x) => x.sport_id === s.id);
              return (
                <button
                  type="button"
                  key={s.id}
                  className="chip"
                  aria-pressed={on}
                  onClick={() => setPicks((a) => (on ? a.filter((x) => x.sport_id !== s.id) : [...a, { sport_id: s.id, level: 'iniciante' }]))}
                >
                  <SportIcon slug={s.slug} size={20} /> {s.name}
                </button>
              );
            })}
          </div>
          {picks.map((pk, i) => {
            const sp = sports.find((s) => s.id === pk.sport_id);
            return (
              <div key={pk.sport_id} className="grid items-end gap-3 border-t border-linha pt-3 sm:grid-cols-[1.2fr_1fr_7rem_auto]">
                <span className="font-semibold">
                  <SportIcon slug={sp?.slug} size={24} /> {sp?.name} {i === 0 && <span className="tag ml-1">principal</span>}
                </span>
                <label className="field">
                  <span className="sr-only">Nível</span>
                  <select className="input" value={pk.level} onChange={(e) => setPicks((a) => a.map((x) => (x.sport_id === pk.sport_id ? { ...x, level: e.target.value as SportPick['level'] } : x)))}>
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {LEVEL_LABELS[l]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="text-sm">Desde</span>
                  <input
                    className="input"
                    inputMode="numeric"
                    maxLength={4}
                    value={pk.since_year ?? ''}
                    onChange={(e) => {
                      const n = Number(e.target.value.replace(/\D/g, ''));
                      setPicks((a) => a.map((x) => (x.sport_id === pk.sport_id ? { ...x, since_year: n >= 1950 && n <= 2100 ? n : null } : x)));
                    }}
                  />
                </label>
                {i > 0 ? (
                  <button type="button" className="text-sm link" onClick={() => setPicks((a) => [pk, ...a.filter((x) => x.sport_id !== pk.sport_id)])}>
                    Tornar principal
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </fieldset>

        <fieldset className="panel flex flex-col gap-4 p-6">
          <legend className="sr-only">Rotina</legend>
          <h2 className="text-3xl">Rotina de treino</h2>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS_SHORT.map((d, i) => {
              const cur = f.preferred_days ?? [];
              return (
                <button type="button" key={d} className="chip" aria-pressed={cur.includes(i)} onClick={() => set('preferred_days', cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort())}>
                  {d}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            {PERIODS.map((pp) => {
              const cur = (f.preferred_periods ?? []) as Period[];
              return (
                <button type="button" key={pp.key} className="chip" aria-pressed={cur.includes(pp.key)} onClick={() => set('preferred_periods', cur.includes(pp.key) ? cur.filter((x) => x !== pp.key) : [...cur, pp.key])}>
                  {pp.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="panel flex flex-col gap-4 p-6">
          <legend className="sr-only">Perguntas</legend>
          <h2 className="text-3xl">Perguntas ({prompts.length} de 3)</h2>
          {prompts.map((q, i) => (
            <label key={q.prompt_key} className="field">
              <span className="flex justify-between gap-3">
                {PROFILE_PROMPTS.find((x) => x.key === q.prompt_key)?.label}
                <button type="button" className="text-sm text-erro" onClick={() => setPrompts((a) => a.filter((_, j) => j !== i))}>
                  Remover
                </button>
              </span>
              <textarea
                className="input"
                maxLength={240}
                value={q.answer}
                placeholder={PROFILE_PROMPTS.find((x) => x.key === q.prompt_key)?.placeholder}
                onChange={(e) => setPrompts((a) => a.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
              />
            </label>
          ))}
          {prompts.length < 3 && (
            <div className="flex flex-wrap gap-2">
              {PROFILE_PROMPTS.filter((x) => !used.has(x.key)).map((x) => (
                <button type="button" key={x.key} className="chip" onClick={() => setPrompts((a) => [...a, { prompt_key: x.key, answer: '' }])}>
                  {x.label}
                </button>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="panel grid gap-5 p-6 sm:grid-cols-2">
          <legend className="sr-only">Redes e privacidade</legend>
          <h2 className="text-3xl sm:col-span-2">Redes e privacidade</h2>
          <label className="field">
            <span>Instagram</span>
            <input className="input" value={f.instagram ?? ''} onChange={(e) => set('instagram', e.target.value)} placeholder="@seuperfil" />
          </label>
          <label className="field">
            <span>Perfil no Strava</span>
            <input className="input" value={f.strava_url ?? ''} onChange={(e) => set('strava_url', e.target.value)} placeholder="https://www.strava.com/athletes/…" />
          </label>
          <label className="flex items-start gap-3 sm:col-span-2">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-acao" checked={f.visibility === 'groups'} onChange={(e) => set('visibility', e.target.checked ? 'groups' : 'public')} />
            <span>
              <strong>Perfil completo só para minha turma</strong>
              <span className="block text-sm text-apoio">Recordes, fotos e estatísticas ficam visíveis só para quem está nos mesmos grupos. Nome, foto e cidade continuam públicos.</span>
            </span>
          </label>
        </fieldset>

        <ErrorText>{error}</ErrorText>
        {ok && <p className="rounded-lg bg-superficie px-3 py-2 font-semibold">{ok}</p>}
        <button className="btn btn-primary self-start" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar perfil'}
        </button>
      </form>

      <RecordsEditor athlete={athlete} sports={sports} onChange={() => router.refresh()} />
      <GalleryEditor athlete={athlete} upload={(file) => upload(file, 'gallery')} onChange={() => router.refresh()} />
    </div>
  );
}

function RecordsEditor({ athlete, sports, onChange }: { athlete: AthleteProfile; sports: Sport[]; onChange: () => void }) {
  const sb = supabaseBrowser();
  const primary = athlete.sports[0]?.sport_id ?? null;
  const [sportId, setSportId] = useState<number | null>(primary);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<RecordKind>('time');
  const [value, setValue] = useState('');
  const [eventName, setEventName] = useState('');
  const [date, setDate] = useState('');
  const [proof, setProof] = useState('');
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState('');
  const sport = sports.find((s) => s.id === sportId);
  const templates = (sport && RECORD_TEMPLATES[sport.slug]) || GENERIC_RECORDS;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    let value_seconds: number | null = null;
    let value_meters: number | null = null;
    if (kind === 'time') value_seconds = parseDuration(value);
    if (kind === 'distance') value_meters = Math.round(Number(value.replace(',', '.')) * 1000) || null;
    if (kind === 'elevation') value_meters = Number(value.replace(/\D/g, '')) || null;
    try {
      await addRecord(sb, athlete.profile.id, { sport_id: sportId, kind, title, value_seconds, value_meters, event_name: eventName, achieved_on: date || null, proof_url: proof, featured });
      setTitle('');
      setValue('');
      setEventName('');
      setDate('');
      setProof('');
      setFeatured(false);
      onChange();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section className="panel flex flex-col gap-4 p-6">
      <h2 className="text-3xl">Recordes e conquistas</h2>
      <ul className="divide-y divide-linha">
        {athlete.records.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              <strong>{r.title}</strong> {r.featured && <span className="text-sm text-apoio">em destaque</span>}
              <span className="block text-sm text-apoio">{[r.sport?.name, r.event_name, r.achieved_on].filter(Boolean).join(', ')}</span>
            </span>
            <span className="font-titulo text-2xl font-bold">{formatRecordValue(r)}</span>
            <button type="button" className="text-sm text-erro" onClick={() => deleteRecord(sb, r.id).then(onChange)}>
              Remover
            </button>
          </li>
        ))}
        {athlete.records.length === 0 && <li className="py-2 text-apoio">Nenhum recorde ainda.</li>}
      </ul>
      <form onSubmit={add} className="grid gap-3 border-t border-linha pt-4 sm:grid-cols-2">
        <label className="field">
          <span>Modalidade</span>
          <select className="input" value={sportId ?? ''} onChange={(e) => setSportId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Nenhuma</option>
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Modelo</span>
          <select
            className="input"
            value=""
            onChange={(e) => {
              const t = templates.find((x) => x.title === e.target.value);
              if (t) {
                setTitle(t.title === 'Conquista' ? '' : t.title);
                setKind(t.kind);
              }
            }}
          >
            <option value="">Escolher…</option>
            {templates.map((t) => (
              <option key={t.title} value={t.title}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Nome</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={80} />
        </label>
        <label className="field">
          <span>Tipo</span>
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as RecordKind)}>
            <option value="time">Tempo</option>
            <option value="distance">Distância</option>
            <option value="elevation">Altimetria</option>
            <option value="milestone">Conquista</option>
          </select>
        </label>
        {kind !== 'milestone' && (
          <label className="field">
            <span>{kind === 'time' ? 'Tempo (h:mm:ss ou mm:ss)' : kind === 'distance' ? 'Distância (km)' : 'Altimetria (m)'}</span>
            <input className="input" value={value} onChange={(e) => setValue(e.target.value)} placeholder={kind === 'time' ? '52:30' : kind === 'distance' ? '21,1' : '1200'} />
          </label>
        )}
        <label className="field">
          <span>Prova ou evento</span>
          <input className="input" value={eventName} onChange={(e) => setEventName(e.target.value)} maxLength={120} />
        </label>
        <label className="field">
          <span>Data</span>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          <span>Link de comprovação</span>
          <input className="input" value={proof} onChange={(e) => setProof(e.target.value)} placeholder="https://…" />
        </label>
        <label className="flex items-center gap-2 font-medium">
          <input type="checkbox" className="h-5 w-5 accent-acao" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
          Destacar no topo
        </label>
        <div className="sm:col-span-2">
          <ErrorText>{error}</ErrorText>
        </div>
        <button className="btn btn-primary btn-sm self-start">Adicionar recorde</button>
      </form>
    </section>
  );
}

function GalleryEditor({ athlete, upload, onChange }: { athlete: AthleteProfile; upload: (f: File) => Promise<string | null>; onChange: () => void }) {
  const sb = supabaseBrowser();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <section className="panel flex flex-col gap-4 p-6">
      <h2 className="text-3xl">Galeria ({athlete.photos.length} de 12)</h2>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {athlete.photos.map((ph) => (
          <li key={ph.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ph.url} alt={ph.caption ?? ''} className="aspect-[4/5] w-full rounded-lg object-cover" />
            <button type="button" className="absolute right-1 top-1 rounded-full bg-black/70 px-2 text-xs text-white" onClick={() => deletePhoto(sb, ph.id).then(onChange)}>
              Remover
            </button>
          </li>
        ))}
      </ul>
      {athlete.photos.length < 12 && (
        <label className="btn btn-ghost btn-sm cursor-pointer self-start">
          {busy ? 'Enviando…' : 'Adicionar foto'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError('');
              try {
                const url = await upload(file);
                if (url) await addPhoto(sb, athlete.profile.id, url);
                onChange();
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      )}
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
