import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RSVP_LABELS, formatClock, formatDayPart, getMyUpcomingEvents, luzDe } from '@partiu/shared';
import { MarcaLuz } from '@/components/ui';
import { supabaseServer } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Minha agenda' };

export default async function AgendaPage() {
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect('/entrar?next=/minha-agenda');
  const items = await getMyUpcomingEvents(sb, user.id, 40);

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="text-5xl">Minha agenda</h1>
      <p className="mt-1 text-apoio">Encontros em que você confirmou presença ou marcou talvez.</p>
      <ol className="mt-10 flex flex-col gap-8">
        {items.length === 0 && (
          <li>
            Nada marcado por enquanto.{' '}
            <Link href="/explorar" className="link">
              Encontre um grupo
            </Link>{' '}
            e confirme presença no próximo treino.
          </li>
        )}
        {items.map(({ status, event: e }) => (
          <li key={e.id}>
            <Link href={`/e/${e.id}`} className={`group flex items-center gap-6 ${e.cancelled ? 'opacity-60' : ''}`}>
              <span className="numero w-[7rem] shrink-0 text-5xl">{formatClock(e.starts_at)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[0.95rem]">
                  <MarcaLuz luz={luzDe(e.starts_at)} /> {formatDayPart(e.starts_at)}
                </span>
                <span className="block text-xl font-titulo group-hover:underline">{e.group?.name}</span>
                <span className="block text-apoio">{[e.title, e.meeting_point].filter(Boolean).join(', ')}</span>
                {e.cancelled && <span className="font-semibold text-erro">Cancelado</span>}
              </span>
              <span className="font-semibold">{status === 'going' ? 'Você vai' : RSVP_LABELS[status]}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
