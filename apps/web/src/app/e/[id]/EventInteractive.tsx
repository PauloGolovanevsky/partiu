'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { RSVP_LABELS, checkIn, getAttendees, getMembership, setRsvp, type Luz, type RsvpStatus } from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { Avatar, ErrorText } from '@/components/ui';

type Attendee = Awaited<ReturnType<typeof getAttendees>>[number];

export function EventInteractive({
  eventId,
  groupId,
  groupSlug,
  cancelled,
  capacity,
  luz,
}: {
  eventId: string;
  groupId: string;
  groupSlug: string;
  cancelled: boolean;
  capacity: number | null;
  luz: Luz;
}) {
  const { user } = useAuth();
  const sb = supabaseBrowser();
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [role, setRole] = useState<'owner' | 'admin' | 'member' | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setAttendees(await getAttendees(sb, eventId).catch(() => []));
    if (user) {
      const m = await getMembership(sb, groupId, user.id).catch(() => null);
      setRole(m?.status === 'active' ? m.role : null);
    }
  }, [sb, eventId, groupId, user]);

  useEffect(() => {
    load();
  }, [load]);

  const mine = attendees.find((a) => a.user_id === user?.id)?.status ?? null;
  const going = attendees.filter((a) => a.status === 'going');
  const maybe = attendees.filter((a) => a.status === 'maybe');
  const isAdmin = role === 'owner' || role === 'admin';
  const full = capacity != null && going.length >= capacity && mine !== 'going';

  async function rsvp(s: RsvpStatus) {
    if (!user) return;
    setError('');
    try {
      await setRsvp(sb, eventId, user.id, mine === s ? null : s);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="mt-8 flex flex-col gap-12">
      {!cancelled && (
        <section>
          {!user ? (
            <Link href={`/entrar?next=/e/${eventId}`} className="btn btn-primary">
              Entrar para confirmar presença
            </Link>
          ) : !role ? (
            <p>
              Para confirmar presença, entre no grupo primeiro.{' '}
              <Link href={`/g/${groupSlug}`} className="link">
                Ir para o grupo
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold">Você vai?</span>
              {(['going', 'maybe', 'not_going'] as const).map((s) => (
                <button key={s} className="chip" data-luz={s === 'going' ? luz : undefined} aria-pressed={mine === s} disabled={s === 'going' && full} onClick={() => rsvp(s)}>
                  {s === 'going' && full ? 'Lotado' : RSVP_LABELS[s]}
                </button>
              ))}
            </div>
          )}
          <div className="mt-3">
            <ErrorText>{error}</ErrorText>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-3xl">
          {going.length} confirmado{going.length === 1 ? '' : 's'}
          {capacity ? ` de ${capacity}` : ''}
        </h2>
        {isAdmin && going.length > 0 && <p className="text-sm text-apoio">Marque quem compareceu para manter o histórico de presença.</p>}
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {going.map((a) => (
            <li key={a.user_id} className="flex items-center gap-3 min-h-14">
              <Link href={a.profile?.username ? `/u/${a.profile.username}` : '#'} className="flex flex-1 items-center gap-3 hover:underline">
                <Avatar name={a.profile?.full_name ?? '?'} url={a.profile?.avatar_url} />
                <span className="font-semibold">{a.profile?.full_name || 'Atleta'}</span>
              </Link>
              {isAdmin ? (
                <label className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-acao"
                    checked={!!a.checked_in_at}
                    onChange={async (e) => {
                      await checkIn(sb, eventId, a.user_id, e.target.checked).catch((err) => setError(err.message));
                      load();
                    }}
                  />
                  Presente
                </label>
              ) : (
                a.checked_in_at && <span className="tag">Presente</span>
              )}
            </li>
          ))}
        </ul>
        {maybe.length > 0 && (
          <p className="mt-4 text-apoio">
            Talvez: {maybe.map((a) => a.profile?.full_name || 'Atleta').join(', ')}
          </p>
        )}
      </section>
    </div>
  );
}
