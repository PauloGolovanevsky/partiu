import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RSVP_LABELS, formatRelativeDay, getMyUpcomingEvents } from '@partiu/shared';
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
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-5xl">Minha agenda</h1>
      <p className="mt-1 text-meio-fio">Encontros em que você confirmou presença ou marcou talvez.</p>
      <ol className="mt-6 flex flex-col gap-3">
        {items.length === 0 && (
          <li className="panel p-6">
            Nada marcado por enquanto.{' '}
            <Link href="/explorar" className="font-semibold text-quadra">
              Encontre um grupo
            </Link>{' '}
            e confirme presença no próximo treino.
          </li>
        )}
        {items.map(({ status, event: e }) => (
          <li key={e.id}>
            <Link href={`/e/${e.id}`} className={`panel flex items-center gap-4 p-4 hover:border-asfalto ${e.cancelled ? 'opacity-60' : ''}`}>
              <span className="text-3xl" aria-hidden>
                {e.group?.sport?.emoji}
              </span>
              <span className="flex-1">
                <span className="block font-display text-2xl font-bold">{formatRelativeDay(e.starts_at)}</span>
                <span className="block font-semibold">
                  {e.title}, {e.group?.name}
                </span>
                {e.cancelled && <span className="text-sm font-semibold text-alerta">Cancelado</span>}
              </span>
              <span className="tag">{RSVP_LABELS[status]}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
