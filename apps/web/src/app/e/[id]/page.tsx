import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatEventDate, getEvent } from '@partiu/shared';
import { supabaseServer } from '@/lib/supabase-server';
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {e.group && (
        <Link href={`/g/${e.group.slug}`} className="font-semibold text-quadra">
          {e.group.sport?.emoji} {e.group.name}
        </Link>
      )}
      <h1 className="mt-2 text-5xl">{e.title}</h1>
      <p className="mt-2 font-display text-3xl font-bold text-asfalto">{formatEventDate(e.starts_at)}</p>
      {e.cancelled && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 font-semibold text-alerta">Este encontro foi cancelado.</p>}
      {e.meeting_point && (
        <p className="mt-3">
          <strong>Encontro:</strong> {e.meeting_point}
        </p>
      )}
      {e.description && <p className="mt-3 max-w-[70ch] whitespace-pre-line">{e.description}</p>}
      <EventInteractive eventId={e.id} groupId={e.group_id} groupSlug={e.group?.slug ?? ''} cancelled={e.cancelled} capacity={e.capacity} />
    </div>
  );
}
