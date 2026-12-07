import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import {
  LEVEL_LABELS,
  PERIODS,
  WEEKDAYS_SHORT,
  computeBadges,
  formatRecordValue,
  getAthleteProfile,
  getProfileByUsername,
  normalizeInstagram,
  paceFor,
  promptLabel,
} from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { Avatar } from '@/components/ui';

const load = cache(async (username: string) => {
  const sb = await supabaseServer();
  const p = await getProfileByUsername(sb, username).catch(() => null);
  return p ? getAthleteProfile(sb, p) : null;
});

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const d = await load((await params).username);
  if (!d) return { title: 'Perfil não encontrado' };
  const sports = d.sports.map((s) => s.sport?.name).filter(Boolean).join(', ');
  return {
    title: `${d.profile.full_name} (@${d.profile.username})`,
    description: [d.profile.tagline, sports, d.profile.city].filter(Boolean).join(' · '),
    openGraph: d.profile.avatar_url ? { images: [d.profile.avatar_url] } : undefined,
  };
}

const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' });

export default async function AthletePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const d = await load(username);
  if (!d) notFound();
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { profile: p, stats, sports, prompts, records, photos, groups } = d;
  const isMe = user?.id === p.id;
  const badges = computeBadges(stats);
  const ig = normalizeInstagram(p.instagram);
  const treinos = Math.max(stats?.checkins_total ?? 0, stats?.events_going ?? 0);

  return (
    <article className="pb-10">
      <div className="h-44 w-full bg-gradient-to-br from-quadra to-asfalto md:h-64">
        {p.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.cover_url} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="mx-auto max-w-5xl px-4">
        <header className="-mt-14 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex items-end gap-4">
            <span className="rounded-full border-4 border-concreto">
              <Avatar name={p.full_name} url={p.avatar_url} size={112} />
            </span>
            <div className="pb-1">
              <h1 className="text-4xl md:text-5xl">{p.full_name}</h1>
              <p className="text-meio-fio">
                @{p.username}
                {p.pronouns ? ` · ${p.pronouns}` : ''}
                {p.city ? ` · ${p.city}` : ''}
              </p>
            </div>
          </div>
          {isMe && (
            <Link href="/perfil" className="btn btn-ghost btn-sm self-start md:self-auto">
              Editar perfil
            </Link>
          )}
        </header>

        {p.tagline && <p className="mt-6 font-display text-3xl font-bold">“{p.tagline}”</p>}
        {p.bio && <p className="mt-3 max-w-[70ch] whitespace-pre-line">{p.bio}</p>}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {sports.map((s) => (
            <span key={s.sport_id} className={`tag ${s.is_primary ? 'bg-quadra-claro text-quadra' : ''}`}>
              {s.sport?.emoji} {s.sport?.name}
            </span>
          ))}
        </div>
        {(ig || p.strava_url) && (
          <p className="mt-3 flex gap-4 font-semibold text-quadra">
            {ig && <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer">Instagram</a>}
            {p.strava_url && <a href={p.strava_url} target="_blank" rel="noreferrer">Strava</a>}
          </p>
        )}

        <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-linha py-5">
          {[
            [treinos, 'treinos em grupo'],
            [stats?.week_streak ?? 0, 'semanas seguidas'],
            [stats?.groups ?? 0, 'grupos'],
          ].map(([v, l]) => (
            <div key={l as string}>
              <dt className="sr-only">{l}</dt>
              <dd className="font-display text-5xl font-extrabold">{v}</dd>
              <p className="text-sm text-meio-fio">{l}</p>
            </div>
          ))}
        </dl>

        {stats === null && (
          <p className="mt-6 rounded-xl bg-papel p-4 text-meio-fio">
            Este atleta mostra recordes, fotos e estatísticas só para quem treina nos mesmos grupos.
          </p>
        )}

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col gap-10">
            {p.current_goal && (
              <section>
                <h2 className="text-3xl">Meta atual</h2>
                <p className="mt-2 text-lg font-semibold">🎯 {p.current_goal}</p>
              </section>
            )}

            {records.length > 0 && (
              <section>
                <h2 className="text-3xl">Recordes e conquistas</h2>
                <ul className="mt-3 divide-y divide-linha">
                  {records.map((r) => {
                    const pace = r.kind === 'time' ? paceFor(r.title, r.value_seconds) : '';
                    return (
                      <li key={r.id} className="flex items-center gap-4 py-3">
                        <span className="text-2xl" aria-hidden>
                          {r.kind === 'milestone' ? '🏁' : r.sport?.emoji ?? '⏱️'}
                        </span>
                        <span className="flex-1">
                          <strong>{r.title}</strong>
                          {r.featured && <span className="ml-2 text-sm">⭐</span>}
                          <span className="block text-sm text-meio-fio">
                            {[r.event_name, r.achieved_on ? monthYear.format(new Date(r.achieved_on + 'T12:00:00')) : null].filter(Boolean).join(' · ')}
                            {r.proof_url && (
                              <>
                                {' · '}
                                <a href={r.proof_url} target="_blank" rel="noreferrer" className="underline">
                                  comprovação
                                </a>
                              </>
                            )}
                          </span>
                        </span>
                        {formatRecordValue(r) && (
                          <span className="text-right">
                            <span className="block font-display text-3xl font-extrabold">{formatRecordValue(r)}</span>
                            {pace && <span className="text-xs text-meio-fio">{pace}</span>}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {photos.length > 0 && (
              <section>
                <h2 className="text-3xl">Fotos</h2>
                <ul className="mt-3 grid grid-cols-3 gap-1">
                  {photos.map((ph) => (
                    <li key={ph.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ph.url} alt={ph.caption ?? ''} className="aspect-[4/5] w-full object-cover" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {prompts.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-3xl">Sobre mim</h2>
                {prompts.map((q) => (
                  <div key={q.id} className="rounded-xl bg-papel p-5">
                    <p className="text-sm font-semibold text-meio-fio">{promptLabel(q.prompt_key)}</p>
                    <p className="mt-1 font-display text-2xl font-bold leading-tight">{q.answer}</p>
                  </div>
                ))}
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-8">
            <section>
              <h2 className="text-2xl">Troféus</h2>
              <ul className="mt-3 grid grid-cols-4 gap-3">
                {badges.map((b) => (
                  <li key={b.key} className={`flex flex-col items-center gap-1 text-center ${b.earned ? '' : 'opacity-35'}`} title={b.description}>
                    <span className={`flex h-14 w-14 items-center justify-center rounded-full text-2xl ${b.earned ? 'border-2 border-faixa bg-faixa/15' : 'bg-linha/60'}`}>
                      {b.emoji}
                    </span>
                    <span className="text-xs leading-tight">{b.title}</span>
                  </li>
                ))}
              </ul>
            </section>

            {(sports.length > 0 || p.preferred_days.length > 0) && (
              <section>
                <h2 className="text-2xl">Como treino</h2>
                <ul className="mt-2 divide-y divide-linha">
                  {sports.map((s) => (
                    <li key={s.sport_id} className="flex justify-between py-2">
                      <span className="font-semibold">
                        {s.sport?.emoji} {s.sport?.name}
                      </span>
                      <span className="text-sm text-meio-fio">
                        {LEVEL_LABELS[s.level]}
                        {s.since_year ? ` · desde ${s.since_year}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
                {p.preferred_days.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    {WEEKDAYS_SHORT.map((d, i) => (
                      <span key={d} className="chip" aria-pressed={p.preferred_days.includes(i)}>
                        {d}
                      </span>
                    ))}
                  </p>
                )}
                {p.preferred_periods.length > 0 && (
                  <p className="mt-2 text-sm text-meio-fio">
                    Prefere treinar de {PERIODS.filter((x) => p.preferred_periods.includes(x.key)).map((x) => x.label.toLowerCase()).join(', ')}.
                  </p>
                )}
              </section>
            )}

            {groups.length > 0 && (
              <section>
                <h2 className="text-2xl">Grupos</h2>
                <ul className="mt-2 flex flex-col gap-1">
                  {groups.map((g) => (
                    <li key={g.id}>
                      <Link href={`/g/${g.slug}`} className="font-semibold hover:text-quadra">
                        {g.sport?.emoji} {g.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </article>
  );
}
