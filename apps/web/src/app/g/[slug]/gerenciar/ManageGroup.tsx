'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  ROLE_LABELS,
  WEEKDAYS,
  addSchedule,
  cancelEvent,
  createEvent,
  deleteGroup,
  formatRelativeDay,
  formatTime,
  getMembers,
  getSchedules,
  getUpcomingEvents,
  manageMember,
  removeSchedule,
  setGroupWhatsapp,
  updateGroup,
  type GroupEvent,
  type GroupWithSport,
  type MemberWithProfile,
  type Schedule,
  type Sport,
} from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { GroupForm } from '@/components/GroupForm';
import { Avatar, ErrorText } from '@/components/ui';

type Tab = 'agenda' | 'membros' | 'dados';

export function ManageGroup({
  group,
  sports,
  whatsapp,
  isOwner,
  userId,
}: {
  group: GroupWithSport;
  sports: Sport[];
  whatsapp: string | null;
  isOwner: boolean;
  userId: string;
}) {
  const sb = supabaseBrowser();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(() => (typeof window !== 'undefined' && window.location.hash === '#membros' ? 'membros' : 'agenda'));
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [events, setEvents] = useState<GroupEvent[]>([]);
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const load = useCallback(async () => {
    const [s, e, m] = await Promise.all([getSchedules(sb, group.id), getUpcomingEvents(sb, group.id, 30), getMembers(sb, group.id)]);
    setSchedules(s);
    setEvents(e);
    setMembers(m);
  }, [sb, group.id]);

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [load]);

  async function run(fn: () => Promise<unknown>, ok?: string) {
    setError('');
    setSaved('');
    try {
      await fn();
      await load();
      if (ok) setSaved(ok);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // --- formulários locais ---
  const [sch, setSch] = useState({ weekday: 6, start_time: '07:00', duration_min: 60, title: 'Treino' });
  const [ev, setEv] = useState({ title: '', starts_at: '', duration_min: 60, meeting_point: '', capacity: '', description: '' });

  const pending = members.filter((m) => m.status === 'pending');
  const active = members.filter((m) => m.status === 'active');

  return (
    <div className="mt-6">
      <div role="tablist" className="mb-6 flex gap-1 border-b border-linha">
        {(
          [
            ['agenda', 'Agenda e encontros'],
            ['membros', `Membros${pending.length ? ` (${pending.length})` : ''}`],
            ['dados', 'Dados do grupo'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px border-b-[3px] px-3 py-2 font-semibold ${tab === k ? 'border-faixa' : 'border-transparent text-meio-fio'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>
      {saved && <p className="mb-4 rounded-lg bg-quadra-claro px-3 py-2 font-medium text-quadra">{saved}</p>}

      {tab === 'agenda' && (
        <div className="flex flex-col gap-8">
          <section className="panel p-6">
            <h2 className="text-3xl">Agenda fixa</h2>
            <p className="text-meio-fio">Cada horário gera os encontros das próximas 4 semanas automaticamente.</p>
            <ul className="mt-4 divide-y divide-linha">
              {schedules.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    <strong>
                      {WEEKDAYS[s.weekday]}, {formatTime(s.start_time)}
                    </strong>{' '}
                    <span className="text-meio-fio">
                      {s.title}, {s.duration_min} min
                    </span>
                  </span>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => confirm('Remover este horário? Encontros futuros sem confirmações também serão removidos.') && run(() => removeSchedule(sb, s.id))}
                  >
                    Remover
                  </button>
                </li>
              ))}
              {schedules.length === 0 && <li className="py-2 text-meio-fio">Nenhum horário fixo.</li>}
            </ul>
            <form
              className="mt-4 grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_6rem_1.4fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => addSchedule(sb, group.id, sch), 'Horário adicionado.');
              }}
            >
              <label className="field">
                <span>Dia</span>
                <select className="input" value={sch.weekday} onChange={(e) => setSch({ ...sch, weekday: Number(e.target.value) })}>
                  {WEEKDAYS.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Horário</span>
                <input type="time" className="input" value={sch.start_time} onChange={(e) => setSch({ ...sch, start_time: e.target.value })} required />
              </label>
              <label className="field">
                <span>Minutos</span>
                <input type="number" min={10} className="input" value={sch.duration_min} onChange={(e) => setSch({ ...sch, duration_min: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span>Nome</span>
                <input className="input" value={sch.title} onChange={(e) => setSch({ ...sch, title: e.target.value })} />
              </label>
              <button className="btn btn-primary btn-sm">Adicionar</button>
            </form>
          </section>

          <section className="panel p-6">
            <h2 className="text-3xl">Marcar um encontro avulso</h2>
            <p className="text-meio-fio">Para provas, treinos especiais ou viagens. Defina vagas se houver limite.</p>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  async () => {
                    await createEvent(sb, group.id, userId, {
                      ...ev,
                      starts_at: new Date(ev.starts_at).toISOString(),
                      capacity: ev.capacity ? Number(ev.capacity) : null,
                    });
                    setEv({ title: '', starts_at: '', duration_min: 60, meeting_point: '', capacity: '', description: '' });
                  },
                  'Encontro criado.',
                );
              }}
            >
              <label className="field sm:col-span-2">
                <span>Título</span>
                <input className="input" value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} required placeholder="Ex.: Treino de subida no Sumaré" />
              </label>
              <label className="field">
                <span>Data e hora</span>
                <input type="datetime-local" className="input" value={ev.starts_at} onChange={(e) => setEv({ ...ev, starts_at: e.target.value })} required />
              </label>
              <label className="field">
                <span>Duração (min)</span>
                <input type="number" min={10} className="input" value={ev.duration_min} onChange={(e) => setEv({ ...ev, duration_min: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span>Ponto de encontro</span>
                <input className="input" value={ev.meeting_point} onChange={(e) => setEv({ ...ev, meeting_point: e.target.value })} placeholder={group.meeting_point ?? ''} />
              </label>
              <label className="field">
                <span>Vagas</span>
                <input type="number" min={1} className="input" value={ev.capacity} onChange={(e) => setEv({ ...ev, capacity: e.target.value })} placeholder="Sem limite" />
              </label>
              <label className="field sm:col-span-2">
                <span>Detalhes</span>
                <textarea className="input" value={ev.description} onChange={(e) => setEv({ ...ev, description: e.target.value })} />
              </label>
              <button className="btn btn-primary self-start">Criar encontro</button>
            </form>
          </section>

          <section>
            <h2 className="mb-3 text-3xl">Próximos encontros</h2>
            <ul className="flex flex-col gap-2">
              {events.map((e) => (
                <li key={e.id} className="panel flex items-center justify-between gap-3 p-4">
                  <span>
                    <a href={`/e/${e.id}`} className="font-semibold hover:text-quadra">
                      {formatRelativeDay(e.starts_at)}: {e.title}
                    </a>
                    <span className="block text-sm text-meio-fio">
                      {e.cancelled ? 'Cancelado' : `${e.going_count} confirmado${e.going_count === 1 ? '' : 's'}`}
                    </span>
                  </span>
                  <button className="btn btn-ghost btn-sm" onClick={() => run(() => cancelEvent(sb, e.id, !e.cancelled))}>
                    {e.cancelled ? 'Reativar' : 'Cancelar'}
                  </button>
                </li>
              ))}
              {events.length === 0 && <li className="text-meio-fio">Nenhum encontro marcado.</li>}
            </ul>
          </section>
        </div>
      )}

      {tab === 'membros' && (
        <div className="flex flex-col gap-8" id="membros">
          {pending.length > 0 && (
            <section>
              <h2 className="mb-3 text-3xl">Pedidos para entrar</h2>
              <ul className="flex flex-col gap-2">
                {pending.map((m) => (
                  <li key={m.user_id} className="panel flex items-center gap-3 p-3">
                    <Avatar name={m.profile?.full_name ?? '?'} url={m.profile?.avatar_url} />
                    <span className="flex-1 font-semibold">{m.profile?.full_name || 'Atleta'}</span>
                    <button className="btn btn-primary btn-sm" onClick={() => run(() => manageMember(sb, group.id, m.user_id, 'approve'), 'Membro aprovado.')}>
                      Aprovar
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => run(() => manageMember(sb, group.id, m.user_id, 'remove'))}>
                      Recusar
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="mb-3 text-3xl">Membros ({active.length})</h2>
            <ul className="flex flex-col gap-2">
              {active.map((m) => (
                <li key={m.user_id} className="panel flex flex-wrap items-center gap-3 p-3">
                  <Avatar name={m.profile?.full_name ?? '?'} url={m.profile?.avatar_url} />
                  <span className="flex-1">
                    <span className="block font-semibold">{m.profile?.full_name || 'Atleta'}</span>
                    <span className="text-sm text-meio-fio">{ROLE_LABELS[m.role]}</span>
                  </span>
                  {m.role !== 'owner' && m.user_id !== userId && (
                    <>
                      {isOwner && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => run(() => manageMember(sb, group.id, m.user_id, m.role === 'admin' ? 'demote' : 'promote'))}
                        >
                          {m.role === 'admin' ? 'Tirar admin' : 'Tornar admin'}
                        </button>
                      )}
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => confirm('Remover este membro do grupo?') && run(() => manageMember(sb, group.id, m.user_id, 'remove'))}
                      >
                        Remover
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {tab === 'dados' && (
        <div className="flex flex-col gap-8">
          <GroupForm
            sports={sports}
            initial={group}
            initialWhatsapp={whatsapp}
            submitLabel="Salvar alterações"
            onSubmit={async ({ group: data, whatsapp: wa }) => {
              await updateGroup(sb, group.id, data);
              await setGroupWhatsapp(sb, group.id, wa);
              setSaved('Alterações salvas.');
              router.refresh();
            }}
          />
          {isOwner && (
            <section className="rounded-2xl border-2 border-alerta/40 p-6">
              <h2 className="text-2xl text-alerta">Excluir grupo</h2>
              <p className="text-meio-fio">Apaga o grupo, a agenda, os encontros e a conversa. Não dá para desfazer.</p>
              <button
                className="btn mt-3 bg-alerta text-white"
                onClick={async () => {
                  if (prompt(`Digite o nome do grupo para confirmar: ${group.name}`) !== group.name) return;
                  await run(() => deleteGroup(sb, group.id));
                  router.push('/perfil');
                }}
              >
                Excluir grupo
              </button>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
