import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense, cache } from 'react';
import {
  LEVEL_LABELS,
  WEEKDAYS,
  formatTime,
  getGroupBySlug,
  getSchedules,
  getUpcomingEvents,
  luzDaHora,
  luzDe,
  mapsUrl,
  normalizeInstagram,
} from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { SportIcon } from '@/components/Icon';
import { fotoDe, recorteDe } from '@/components/ui';
import { GroupInteractive } from './GroupInteractive';
import { GroupLocation } from './GroupLocation';

const load = cache(async (slug: string) => getGroupBySlug(await supabaseServer(), slug));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = await load((await params).slug);
  if (!g) return { title: 'Grupo não encontrado' };
  const where = [g.neighborhood, g.city].filter(Boolean).join(', ');
  return {
    title: g.name,
    description: `${g.sport?.name ?? 'Grupo'} em ${where}. ${g.description.slice(0, 140)}`,
    openGraph: g.cover_url ? { images: [g.cover_url] } : undefined,
  };
}

export default async function GroupPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = await load(slug);
  if (!g) notFound();
  const sb = await supabaseServer();
  const [schedules, events] = await Promise.all([getSchedules(sb, g.id), getUpcomingEvents(sb, g.id, 8)]);
  const luz = events[0] ? luzDe(events[0].starts_at) : schedules[0] ? luzDaHora(Number(schedules[0].start_time.slice(0, 2))) : 'dia';
  const ig = normalizeInstagram(g.instagram);
  const map = mapsUrl(g.lat, g.lng, g.meeting_point ? `${g.meeting_point}, ${g.city}` : null);

  return (
    <article>
      <header className="hero sobre-foto min-h-[480px] pt-20 md:min-h-[560px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fotoDe(g.cover_url, luz)} alt="" style={recorteDe(g.cover_url, luz)} />
        <div className="mx-auto w-full max-w-6xl px-5 pb-8">
          <h1 className="text-[clamp(2.6rem,6vw,4.6rem)]">{g.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-lg font-semibold">
            <SportIcon slug={g.sport?.slug} />
            {[g.sport?.name, g.neighborhood, g.city, g.state].filter(Boolean).join(', ')}
          </p>
          <p className="mt-2 text-apoio">
            {[
              LEVEL_LABELS[g.level],
              g.beginner_friendly && g.level !== 'iniciante' && 'aceita iniciantes',
              g.women_only && 'só mulheres',
              g.is_free ? 'gratuito' : g.price_info || 'pago',
              g.join_policy === 'approval' && 'entrada com aprovação',
              g.verified && 'verificado',
              g.is_demo && 'grupo de demonstração',
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-12 lg:grid-cols-[1fr_340px] lg:gap-20">
        <div className="flex min-w-0 flex-col gap-12">
          {g.description && (
            <section>
              <h2 className="mb-2 text-3xl">Sobre</h2>
              <p className="max-w-[70ch] whitespace-pre-line">{g.description}</p>
              {g.pace_info && (
                <p className="mt-3">
                  <strong>Ritmo:</strong> {g.pace_info}
                </p>
              )}
            </section>
          )}

          <Suspense>
          <GroupInteractive
            group={{
              id: g.id,
              slug: g.slug!,
              name: g.name,
              owner_id: g.owner_id,
              is_claimed: g.is_claimed,
              join_policy: g.join_policy,
              member_count: g.member_count,
            }}
            events={events}
          />
          </Suspense>
        </div>

        <aside className="flex flex-col gap-12">
          <section>
            <h2 className="text-2xl">Toda semana</h2>
            {schedules.length === 0 ? (
              <p className="mt-2 text-apoio">Sem horário fixo. Fique de olho nos encontros marcados.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {schedules.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3">
                    <span>
                      <strong>{WEEKDAYS[s.weekday]}</strong>
                      <span className="block text-sm text-apoio">{s.title}</span>
                    </span>
                    <span className="numero text-4xl">{formatTime(s.start_time)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {(g.meeting_point || g.lat != null) && (
            <section className="flex flex-col gap-4">
              <h2 className="text-2xl">Ponto de encontro</h2>
              {g.meeting_point && <p>{g.meeting_point}</p>}
              {g.lat != null && g.lng != null && <GroupLocation lat={g.lat} lng={g.lng} sport={g.sport?.slug} />}
              {map && (
                <a href={map} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm self-start">
                  Abrir no Google Maps
                </a>
              )}
            </section>
          )}

          {ig && (
            <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer" className="link">
              @{ig} no Instagram
            </a>
          )}
        </aside>
      </div>
    </article>
  );
}
