'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  RSVP_LABELS,
  ROLE_LABELS,
  claimGroup,
  formatMembers,
  formatClock,
  formatDayPart,
  luzDe,
  getGroupWhatsapp,
  getMembers,
  getMembership,
  getMyRsvps,
  joinGroup,
  leaveGroup,
  reportGroup,
  setRsvp,
  type GroupEvent,
  type MemberWithProfile,
  type RsvpStatus,
} from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { Avatar, ErrorText, MarcaLuz } from '@/components/ui';
import { GroupChat } from './GroupChat';

type GroupLite = {
  id: string;
  slug: string;
  name: string;
  owner_id: string | null;
  is_claimed: boolean;
  join_policy: 'open' | 'approval';
  member_count: number;
};

type Membership = { role: 'owner' | 'admin' | 'member'; status: 'active' | 'pending' } | null;

export function GroupInteractive({ group, events }: { group: GroupLite; events: GroupEvent[] }) {
  const { user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const sb = supabaseBrowser();
  const [membership, setMembership] = useState<Membership>(null);
  const [rsvps, setRsvps] = useState<Record<string, RsvpStatus>>({});
  const [counts, setCounts] = useState<Record<string, number>>(() => Object.fromEntries(events.map((e) => [e.id, e.going_count])));
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const [tab, setTab] = useState<'encontros' | 'membros' | 'conversa'>('encontros');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isActive = membership?.status === 'active';
  const isAdmin = isActive && (membership?.role === 'owner' || membership?.role === 'admin');

  const refresh = useCallback(async () => {
    const m = await getMembers(sb, group.id).catch(() => []);
    setMembers(m);
    if (!user) {
      setMembership(null);
      return;
    }
    const mine = await getMembership(sb, group.id, user.id).catch(() => null);
    setMembership(mine ? { role: mine.role, status: mine.status } : null);
    if (mine?.status === 'active') {
      setWhatsapp(await getGroupWhatsapp(sb, group.id));
      setRsvps(await getMyRsvps(sb, user.id, events.map((e) => e.id)).catch(() => ({})));
    }
  }, [sb, group.id, user, events]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function requireLogin() {
    router.push(`/entrar?next=/g/${group.slug}`);
  }

  async function onJoin() {
    if (!user) return requireLogin();
    setBusy(true);
    setError('');
    try {
      await joinGroup(sb, group.id);
      await refresh();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onLeave() {
    if (!confirm(`Sair do grupo ${group.name}?`)) return;
    setBusy(true);
    try {
      await leaveGroup(sb, group.id);
      setWhatsapp(null);
      setRsvps({});
      await refresh();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onRsvp(eventId: string, status: RsvpStatus) {
    if (!user) return requireLogin();
    const prev = rsvps[eventId] ?? null;
    const next = prev === status ? null : status;
    setRsvps((r) => {
      const c = { ...r };
      if (next) c[eventId] = next;
      else delete c[eventId];
      return c;
    });
    setCounts((c) => ({ ...c, [eventId]: (c[eventId] ?? 0) + (next === 'going' ? 1 : 0) - (prev === 'going' ? 1 : 0) }));
    try {
      await setRsvp(sb, eventId, user.id, next);
    } catch (e) {
      setError((e as Error).message);
      await refresh();
    }
  }

  const isNew = params.get('novo') === '1';
  const pending = members.filter((m) => m.status === 'pending');

  return (
    <>
      {isNew && (
        <p className="rounded-xl bg-superficie px-4 py-3 font-semibold">
          Grupo publicado. Compartilhe o link desta página com a sua turma.
        </p>
      )}

      <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-titulo text-2xl font-bold">
            {group.is_claimed ? formatMembers(members.filter((m) => m.status === 'active').length || group.member_count) : 'Perfil ainda sem organizador'}
          </p>
          <p className="text-sm text-apoio">
            {!group.is_claimed
              ? 'Este grupo foi cadastrado pela curadoria do Partiu.'
              : isActive
                ? `Você é ${ROLE_LABELS[membership!.role].toLowerCase()} deste grupo.`
                : membership?.status === 'pending'
                  ? 'Seu pedido está aguardando aprovação.'
                  : group.join_policy === 'approval'
                    ? 'A entrada passa pela aprovação de um admin.'
                    : 'Entre para confirmar presença e conversar com a turma.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Link href={`/g/${group.slug}/gerenciar`} className="btn btn-ghost">
              Gerenciar
            </Link>
          )}
          {group.is_claimed && !membership && (
            <button onClick={onJoin} className="btn btn-primary" disabled={busy}>
              {group.join_policy === 'approval' ? 'Pedir para entrar' : 'Entrar no grupo'}
            </button>
          )}
          {membership && membership.role !== 'owner' && (
            <button onClick={onLeave} className="btn btn-ghost" disabled={busy}>
              {membership.status === 'pending' ? 'Cancelar pedido' : 'Sair do grupo'}
            </button>
          )}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer" className="btn btn-primary">
              Grupo no WhatsApp
            </a>
          )}
        </div>
      </section>
      <ErrorText>{error}</ErrorText>

      {!group.is_claimed && <ClaimBox groupId={group.id} />}

      <div>
        <div role="tablist" aria-label="Seções do grupo" className="mb-7 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-linha">
          {(
            [
              ['encontros', 'Próximos treinos'],
              ['membros', 'Membros'],
              ['conversa', 'Conversa'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`-mb-px border-b-2 whitespace-nowrap px-3 py-3 font-semibold ${tab === key ? 'border-texto text-texto' : 'border-transparent text-apoio'}`}
            >
              {label}
              {key === 'membros' && isAdmin && pending.length > 0 && (
                <span className="ml-1.5 rounded-full bg-acao px-1.5 text-sobre-acao text-xs">{pending.length}</span>
              )}
            </button>
          ))}
        </div>

        {tab === 'encontros' && (
          <ul className="flex flex-col gap-7">
            {events.length === 0 && <li className="text-apoio">Nenhum encontro marcado ainda.</li>}
            {events.map((e) => {
              const mine = rsvps[e.id];
              const full = e.capacity != null && (counts[e.id] ?? 0) >= e.capacity && mine !== 'going';
              return (
                <li key={e.id} className={`flex flex-col gap-3 sm:flex-row sm:items-center ${e.cancelled ? 'opacity-60' : ''}`}>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline gap-3">
                      <span className="numero text-4xl">{formatClock(e.starts_at)}</span>
                      <span className="flex items-center gap-2 text-apoio">
                        <MarcaLuz luz={luzDe(e.starts_at)} /> {formatDayPart(e.starts_at)}
                      </span>
                    </p>
                    <Link href={`/e/${e.id}`} className="font-semibold hover:underline">
                      {e.title}
                    </Link>
                    <p className="text-sm text-apoio">
                      {e.cancelled
                        ? 'Cancelado'
                        : `${counts[e.id] ?? 0} confirmado${(counts[e.id] ?? 0) === 1 ? '' : 's'}${e.capacity ? ` de ${e.capacity} vagas` : ''}`}
                      {e.meeting_point ? `, ${e.meeting_point}` : ''}
                    </p>
                  </div>
                  {!e.cancelled && isActive && (
                    <div className="flex gap-1.5" role="group" aria-label={`Presença em ${e.title}`}>
                      {(['going', 'maybe', 'not_going'] as const).map((s) => (
                        <button
                          key={s}
                          className="chip"
                          data-luz={s === 'going' ? luzDe(e.starts_at) : undefined}
                          aria-pressed={mine === s}
                          disabled={s === 'going' && full}
                          onClick={() => onRsvp(e.id, s)}
                        >
                          {s === 'going' && full ? 'Lotado' : RSVP_LABELS[s]}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
            {!isActive && events.length > 0 && group.is_claimed && (
              <li className="text-sm text-apoio">Entre no grupo para confirmar presença.</li>
            )}
          </ul>
        )}

        {tab === 'membros' && (
          <ul className="grid gap-2 sm:grid-cols-2">
            {members
              .filter((m) => m.status === 'active')
              .map((m) => (
                <li key={m.user_id}>
                  <Link href={m.profile?.username ? `/u/${m.profile.username}` : '#'} className="flex items-center gap-3 min-h-14 hover:underline">
                  <Avatar name={m.profile?.full_name ?? '?'} url={m.profile?.avatar_url} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{m.profile?.full_name || 'Atleta'}</span>
                    <span className="text-sm text-apoio">{ROLE_LABELS[m.role]}</span>
                  </span>
                  </Link>
                </li>
              ))}
            {members.length === 0 && <li className="text-apoio">Ninguém por aqui ainda. Seja a primeira pessoa.</li>}
            {isAdmin && pending.length > 0 && (
              <li className="sm:col-span-2">
                <Link href={`/g/${group.slug}/gerenciar#membros`} className="link">
                  {pending.length} pedido{pending.length > 1 ? 's' : ''} aguardando aprovação
                </Link>
              </li>
            )}
          </ul>
        )}

        {tab === 'conversa' &&
          (isActive && user ? (
            <GroupChat groupId={group.id} userId={user.id} />
          ) : (
            <p className="text-apoio">A conversa é só para membros do grupo.</p>
          ))}
      </div>

      {user && <ReportLink groupId={group.id} userId={user.id} />}
    </>
  );
}

function ClaimBox({ groupId }: { groupId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!user) return;
    try {
      await claimGroup(supabaseBrowser(), groupId, user.id, msg);
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <section className="panel p-5">
      <h2 className="text-2xl">Você organiza este grupo?</h2>
      {sent ? (
        <p className="mt-1">Recebemos seu pedido. Vamos confirmar com você e liberar o painel do organizador.</p>
      ) : !open ? (
        <>
          <p className="mt-1 text-apoio">Assuma o perfil para publicar a agenda, receber membros e conversar com a turma.</p>
          {user ? (
            <button className="btn btn-ghost btn-sm mt-3" onClick={() => setOpen(true)}>
              Assumir este grupo
            </button>
          ) : (
            <Link href="/entrar" className="btn btn-ghost btn-sm mt-3">
              Entrar para assumir
            </Link>
          )}
        </>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <label className="field">
            <span>Como podemos confirmar que você organiza o grupo?</span>
            <textarea className="input" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ex.: sou o @perfil no Instagram do grupo" />
          </label>
          <ErrorText>{error}</ErrorText>
          <button className="btn btn-primary btn-sm self-start" onClick={send}>
            Enviar pedido
          </button>
        </div>
      )}
    </section>
  );
}

function ReportLink({ groupId, userId }: { groupId: string; userId: string }) {
  const [done, setDone] = useState(false);
  async function report() {
    const reason = prompt('O que há de errado com este grupo?');
    if (!reason || reason.trim().length < 3) return;
    await reportGroup(supabaseBrowser(), groupId, userId, reason).catch(() => null);
    setDone(true);
  }
  return (
    <p className="text-sm text-apoio">
      {done ? 'Denúncia enviada. Obrigado.' : (
        <button onClick={report} className="underline">
          Denunciar este grupo
        </button>
      )}
    </p>
  );
}
