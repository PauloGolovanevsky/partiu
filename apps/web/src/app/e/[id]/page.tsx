import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatClock, formatDayPart, formatEventDate, getEvent, luzDe } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
import { SportIcon } from '@/components/Icon';
import { fotoDe, recorteDe } from '@/components/ui';
import { EventInteractive } from './EventInteractive';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const e = await getEvent(await supabaseServer(), (await params).id).catch(() => null);
  return { title: e ? `${e.title}, ${e.group?.name}` : 'Encontro' };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const e = await getEvent(await supabaseServer(), id);
  if (!e) notFound();

  const luz = luzDe(e.starts_at);
  return (
    <article>
      <header className="hero sobre-foto min-h-[560px] pt-20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fotoDe(null, luz)} alt="" style={recorteDe(null, luz)} />
        <div className="mx-auto w-full max-w-3xl px-5 pb-6">
          <p className="text-xl font-semibold">{formatDayPart(e.starts_at)}</p>
          <p className="numero -ml-1 text-[clamp(6.5rem,18vw,11rem)]">{formatClock(e.starts_at)}</p>
          <h1 className="mt-4 text-3xl">{e.title}</h1>
          {e.group && (
            <Link href={`/g/${e.group.slug}`} className="link mt-3 inline-flex items-center gap-2 text-lg">
              <SportIcon slug={e.group.sport?.slug} /> {e.group.name}
            </Link>
          )}
          <p className="mt-2 text-lg">{[formatEventDate(e.starts_at), e.meeting_point].filter(Boolean).join(', ')}</p>
          {e.cancelled && <p className="mt-3 font-semibold text-erro">Este encontro foi cancelado.</p>}
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-5">
        {e.description && <p className="mt-6 max-w-[70ch] whitespace-pre-line text-lg">{e.description}</p>}
        <EventInteractive eventId={e.id} groupId={e.group_id} groupSlug={e.group?.slug ?? ''} cancelled={e.cancelled} capacity={e.capacity} luz={luz} />
      </div>
    </article>
  );
}
