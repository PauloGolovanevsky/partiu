import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import {
  LEVEL_LABELS,
  PERIODS,
  WEEKDAYS,
  computeBadges,
  formatRecordValue,
  getAthleteProfile,
  getProfileByUsername,
  luzDaHora,
  normalizeInstagram,
  paceFor,
  promptLabel,
} from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { Icon, SportIcon } from '@/components/Icon';
import { fotoDe, recorteDe } from '@/components/ui';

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
    description: [d.profile.tagline, sports, d.profile.city].filter(Boolean).join(', '),
    openGraph: d.profile.avatar_url ? { images: [d.profile.avatar_url] } : undefined,
  };
}

const monthYear = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

export default async function AthletePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const d = await load(username);
  if (!d) notFound();
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  const { profile: p, stats, sports, prompts, records, photos, groups, hours } = d;
  const isMe = user?.id === p.id;
  const earned = computeBadges(stats).filter((b) => b.earned);
  const ig = normalizeInstagram(p.instagram);
  const conta = Array.from({ length: 18 }, (_, i) => hours.filter((h) => Math.floor(h) === i + 5).length);
  const max = Math.max(1, ...conta);
  const pico = max / Math.max(1, hours.length) >= 0.2 && hours.length >= 3 ? conta.indexOf(max) + 5 : null;
  const luz = hours.length ? luzDaHora(conta.indexOf(max) + 5) : 'entardecer';
  const dias = p.preferred_days.map((d) => WEEKDAYS[d].toLowerCase()).join(', ');
  const periodos = PERIODS.filter((x) => p.preferred_periods.includes(x.key)).map((x) => x.label.toLowerCase()).join(', ');

  return (
    <article>
      <header className="hero sobre-foto min-h-[560px] pt-20 md:min-h-[640px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fotoDe(p.cover_url ?? p.avatar_url, luz)} alt={p.cover_url || p.avatar_url ? `Foto de ${p.full_name}` : ''} style={recorteDe(p.cover_url ?? p.avatar_url, luz)} />
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-end justify-between gap-6 px-5 pb-6">
          <div>
            <h1 className="text-[clamp(2.8rem,8vw,5.6rem)]">{p.full_name || 'Atleta'}</h1>
            <p className="mt-3 text-lg">{[`@${p.username}`, p.pronouns, p.city].filter(Boolean).join(', ')}</p>
            {p.tagline && <p className="mt-1 text-lg">{p.tagline}</p>}
          </div>
          {isMe && (
            <Link href="/perfil" className="btn btn-ghost">
              Editar perfil
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5">
        {p.bio && <p className="mt-6 max-w-[60ch] whitespace-pre-line text-xl">{p.bio}</p>}
        {(ig || p.strava_url) && (
          <p className="mt-5 flex gap-6">
            {ig && <a className="link" href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer">Instagram</a>}
            {p.strava_url && <a className="link" href={p.strava_url} target="_blank" rel="noreferrer">Strava</a>}
          </p>
        )}
        {stats === null && <p className="mt-8 text-apoio">Recordes, fotos e números deste perfil aparecem só para quem treina nos mesmos grupos.</p>}

        {hours.length > 0 && (
          <section className="mt-16">
            <h2 className="max-w-[20ch] text-4xl">
              {`${hours.length} treino${hours.length === 1 ? '' : 's'} em turma${pico != null ? `, mais vezes às ${pico}h` : ''}`}
            </h2>
            <div role="img" aria-label="Treinos por hora do dia" className="mt-8">
              <div className="flex h-40 items-end gap-1">
                {conta.map((n, i) => (
                  <span key={i} className="flex-1 rounded-[3px]" style={{ height: n ? `${Math.max(5, (n / max) * 100)}%` : 3, background: n ? `var(--luz-${luzDaHora(i + 5)})` : 'var(--linha)' }} />
                ))}
              </div>
              <div className="mt-2 flex gap-1 text-sm text-apoio">
                {conta.map((_, i) => (
                  <span key={i} className="flex flex-1 justify-center whitespace-nowrap">
                    {[6, 12, 18].includes(i + 5) ? `${i + 5}h` : ''}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="mt-20 grid gap-16 lg:grid-cols-[1.4fr_1fr] lg:gap-24">
          <div className="flex flex-col gap-16">
            {records.length > 0 && (
              <section>
                <h2 className="text-2xl">Recordes</h2>
                <ul className="mt-6 flex flex-col gap-6">
                  {records.map((r) => {
                    const value = formatRecordValue(r);
                    return (
                      <li key={r.id} className="flex items-center justify-between gap-4">
                        <span>
                          <strong className="text-lg">{r.title}</strong>
                          <span className="block text-apoio">
                            {[r.event_name, r.achieved_on ? monthYear.format(new Date(r.achieved_on + 'T12:00:00')) : null, r.kind === 'time' ? paceFor(r.title, r.value_seconds) : null].filter(Boolean).join(', ')}
                          </span>
                          {r.proof_url && (
                            <a href={r.proof_url} target="_blank" rel="noreferrer" className="link text-sm">
                              Ver comprovação
                            </a>
                          )}
                        </span>
                        {value ? <span className="numero text-5xl">{value}</span> : <Icon name="flag" size={32} />}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {prompts.length > 0 && (
              <section>
                <h2 className="text-2xl">Como é treinar comigo</h2>
                <dl className="mt-6 flex flex-col gap-7">
                  {prompts.map((q) => (
                    <div key={q.id}>
                      <dt className="text-apoio">{promptLabel(q.prompt_key)}</dt>
                      <dd className="mt-1 text-2xl font-semibold leading-snug">{q.answer}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-14">
            {(sports.length > 0 || dias || periodos) && (
              <section>
                <h2 className="text-2xl">Esportes</h2>
                <ul className="mt-5 flex flex-col gap-4">
                  {sports.map((s) => (
                    <li key={s.sport_id} className="flex items-center gap-4">
                      <SportIcon slug={s.sport?.slug} size={30} />
                      <strong className="flex-1">{s.sport?.name}</strong>
                      <span className="text-apoio">{s.since_year ? `desde ${s.since_year}` : LEVEL_LABELS[s.level].toLowerCase()}</span>
                    </li>
                  ))}
                </ul>
                {(dias || periodos) && <p className="mt-4 text-apoio">{`Costuma treinar ${[dias, periodos && `de ${periodos}`].filter(Boolean).join(', ')}.`}</p>}
              </section>
            )}
            {p.current_goal && (
              <section>
                <h2 className="text-2xl">Meta atual</h2>
                <p className="mt-3 text-2xl font-semibold leading-snug">{p.current_goal}</p>
              </section>
            )}
            {earned.length > 0 && (
              <section>
                <h2 className="text-2xl">Conquistas</h2>
                <ul className="mt-5 flex flex-col gap-4">
                  {earned.map((b) => (
                    <li key={b.key} className="flex items-center gap-4">
                      <Icon name={b.icon} size={30} />
                      <span>
                        <strong className="block">{b.title}</strong>
                        <span className="text-[0.95rem] text-apoio">{b.description}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {groups.length > 0 && (
              <section>
                <h2 className="text-2xl">Grupos</h2>
                <ul className="mt-3 flex flex-col">
                  {groups.map((g) => (
                    <li key={g.id}>
                      <Link href={`/g/${g.slug}`} className="flex min-h-12 items-center gap-4 font-semibold hover:underline">
                        <SportIcon slug={g.sport?.slug} size={26} /> {g.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>

        {photos.length > 0 && (
          <section className="mt-20">
            <h2 className="text-2xl">Galeria</h2>
            <ul className="mt-5 columns-2 gap-1.5 md:columns-3">
              {photos.map((ph) => (
                <li key={ph.id} className="mb-1.5 break-inside-avoid">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt={ph.caption ?? ''} loading="lazy" className="w-full" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
