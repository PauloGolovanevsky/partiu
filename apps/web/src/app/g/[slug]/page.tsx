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
  mapsUrl,
  normalizeInstagram,
} from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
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
  const ig = normalizeInstagram(g.instagram);
  const map = mapsUrl(g.lat, g.lng, g.meeting_point ? `${g.meeting_point}, ${g.city}` : null);

  return (
    <article>
      <header className="border-b border-linha bg-papel">
        {g.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={g.cover_url} alt="" className="h-48 w-full object-cover md:h-72" />
        )}
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="flex items-center gap-2 font-semibold text-quadra">
            <span aria-hidden className="text-2xl">
              {g.sport?.emoji}
            </span>
            {g.sport?.name}
          </p>
          <h1 className="mt-1 text-5xl md:text-6xl">{g.name}</h1>
          <p className="mt-2 text-lg text-meio-fio">
            {[g.neighborhood, g.city, g.state].filter(Boolean).join(', ')}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <span className="tag">{LEVEL_LABELS[g.level]}</span>
            {g.beginner_friendly && <span className="tag">Aceita iniciantes</span>}
            {g.women_only && <span className="tag">Só mulheres</span>}
            <span className="tag">{g.is_free ? 'Gratuito' : g.price_info || 'Pago'}</span>
            {g.join_policy === 'approval' && <span className="tag">Entrada com aprovação</span>}
            {g.verified && <span className="tag bg-quadra-claro text-quadra">Verificado</span>}
            {g.is_demo && <span className="tag bg-faixa/30 text-asfalto">Grupo de demonstração</span>}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-8">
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

        <aside className="flex flex-col gap-5">
          <section className="panel p-5">
            <h2 className="text-2xl">Agenda fixa</h2>
            {schedules.length === 0 ? (
              <p className="mt-2 text-meio-fio">Sem horário fixo. Fique de olho nos encontros marcados.</p>
            ) : (
              <ul className="mt-3 divide-y divide-linha">
                {schedules.map((s) => (
                  <li key={s.id} className="flex items-baseline justify-between gap-3 py-2">
                    <span>
                      <strong>{WEEKDAYS[s.weekday]}</strong>
                      <span className="block text-sm text-meio-fio">{s.title}</span>
                    </span>
                    <span className="font-display text-2xl font-bold tabular-nums">{formatTime(s.start_time)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {(g.meeting_point || g.lat != null) && (
            <section className="panel flex flex-col gap-3 p-5">
              <h2 className="text-2xl">Ponto de encontro</h2>
              {g.meeting_point && <p>{g.meeting_point}</p>}
              {g.lat != null && g.lng != null && <GroupLocation lat={g.lat} lng={g.lng} emoji={g.sport?.emoji ?? '📍'} />}
              {map && (
                <a href={map} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm self-start">
                  Abrir no Google Maps
                </a>
              )}
            </section>
          )}

          {ig && (
            <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer" className="panel p-5 font-semibold hover:border-asfalto">
              Instagram: @{ig}
            </a>
          )}
        </aside>
      </div>
    </article>
  );
}
