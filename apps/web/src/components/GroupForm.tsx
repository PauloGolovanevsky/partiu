'use client';

import { useState } from 'react';
import {
  DEFAULT_CENTER,
  LEVELS,
  LEVEL_LABELS,
  WEEKDAYS,
  firstError,
  groupSchema,
  uploadMedia,
  whatsappSchema,
  type Group,
  type GroupInput,
  type ScheduleInput,
  type Sport,
} from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { useGeolocation } from '@/lib/useGeo';
import { PointPicker } from './maps';
import { ErrorText } from './ui';

export type GroupFormSubmit = { group: GroupInput; schedules: ScheduleInput[]; whatsapp: string };

export function GroupForm({
  sports,
  initial,
  initialWhatsapp,
  withSchedules,
  submitLabel,
  onSubmit,
}: {
  sports: Sport[];
  initial?: Group;
  initialWhatsapp?: string | null;
  withSchedules?: boolean;
  submitLabel: string;
  onSubmit: (data: GroupFormSubmit) => Promise<void>;
}) {
  const { user } = useAuth();
  const geo = useGeolocation();
  const [f, setF] = useState<GroupInput>({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    sport_id: initial?.sport_id ?? sports.find((s) => s.slug === 'corrida')?.id ?? sports[0]?.id ?? 0,
    level: initial?.level ?? 'todos',
    city: initial?.city ?? '',
    state: initial?.state ?? '',
    neighborhood: initial?.neighborhood ?? '',
    meeting_point: initial?.meeting_point ?? '',
    lat: initial?.lat ?? null,
    lng: initial?.lng ?? null,
    beginner_friendly: initial?.beginner_friendly ?? true,
    women_only: initial?.women_only ?? false,
    is_free: initial?.is_free ?? true,
    price_info: initial?.price_info ?? '',
    pace_info: initial?.pace_info ?? '',
    instagram: initial?.instagram ?? '',
    cover_url: initial?.cover_url ?? '',
    join_policy: initial?.join_policy ?? 'open',
    is_public: initial?.is_public ?? true,
  });
  const [schedules, setSchedules] = useState<ScheduleInput[]>(
    withSchedules ? [{ weekday: 6, start_time: '07:00', duration_min: 60, title: 'Treino' }] : [],
  );
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp ?? '');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof GroupInput>(k: K, v: GroupInput[K]) => setF((p) => ({ ...p, [k]: v }));

  async function onCover(file: File | undefined) {
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) return setError('A imagem precisa ter até 5 MB.');
    setUploading(true);
    try {
      set('cover_url', await uploadMedia(supabaseBrowser(), user.id, file, file.type, 'covers'));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const parsed = groupSchema.safeParse(f);
    if (!parsed.success) return setError(firstError(parsed.error));
    const wa = whatsappSchema.safeParse(whatsapp);
    if (!wa.success) return setError(firstError(wa.error));
    setBusy(true);
    try {
      await onSubmit({ group: f, schedules, whatsapp });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const point = f.lat != null && f.lng != null ? { lat: Number(f.lat), lng: Number(f.lng) } : null;
  const fallback: [number, number] = geo.coords ? [geo.coords.lat, geo.coords.lng] : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];

  return (
    <form onSubmit={submit} className="flex flex-col gap-8">
      <fieldset className="panel grid gap-5 p-6 sm:grid-cols-2">
        <legend className="sr-only">Sobre o grupo</legend>
        <h2 className="text-3xl sm:col-span-2">Sobre o grupo</h2>
        <label className="field sm:col-span-2">
          <span>Nome do grupo</span>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} required maxLength={80} />
        </label>
        <label className="field">
          <span>Modalidade</span>
          <select className="input" value={f.sport_id} onChange={(e) => set('sport_id', Number(e.target.value))}>
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.emoji} {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Nível</span>
          <select className="input" value={f.level} onChange={(e) => set('level', e.target.value as GroupInput['level'])}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="field sm:col-span-2">
          <span>Descrição</span>
          <textarea
            className="input min-h-28"
            value={f.description}
            onChange={(e) => set('description', e.target.value)}
            maxLength={4000}
            placeholder="Como é o treino, o que levar, regras do grupo."
          />
        </label>
        <label className="field sm:col-span-2">
          <span>Ritmo ou pace</span>
          <input
            className="input"
            value={f.pace_info ?? ''}
            onChange={(e) => set('pace_info', e.target.value)}
            placeholder="Ex.: pace 5:30 a 7:00/km, média 22 km/h"
          />
        </label>
        <div className="flex flex-wrap gap-x-6 gap-y-3 sm:col-span-2">
          <Check label="Aceita iniciantes" checked={!!f.beginner_friendly} onChange={(v) => set('beginner_friendly', v)} />
          <Check label="Só mulheres" checked={!!f.women_only} onChange={(v) => set('women_only', v)} />
          <Check label="Gratuito" checked={!!f.is_free} onChange={(v) => set('is_free', v)} />
        </div>
        {!f.is_free && (
          <label className="field sm:col-span-2">
            <span>Valor</span>
            <input className="input" value={f.price_info ?? ''} onChange={(e) => set('price_info', e.target.value)} placeholder="Ex.: R$ 120/mês ou rateio da quadra" />
          </label>
        )}
        <div className="field sm:col-span-2">
          <span>Foto de capa</span>
          {f.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.cover_url} alt="Capa atual" className="h-40 w-full rounded-xl object-cover" />
          )}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onCover(e.target.files?.[0])} disabled={uploading} />
          <small>{uploading ? 'Enviando…' : 'JPG, PNG ou WebP até 5 MB.'}</small>
        </div>
      </fieldset>

      <fieldset className="panel grid gap-5 p-6 sm:grid-cols-2">
        <legend className="sr-only">Onde</legend>
        <h2 className="text-3xl sm:col-span-2">Onde vocês se encontram</h2>
        <label className="field">
          <span>Cidade</span>
          <input className="input" value={f.city} onChange={(e) => set('city', e.target.value)} required />
        </label>
        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <label className="field">
            <span>Bairro</span>
            <input className="input" value={f.neighborhood ?? ''} onChange={(e) => set('neighborhood', e.target.value)} />
          </label>
          <label className="field">
            <span>UF</span>
            <input className="input uppercase" maxLength={2} value={f.state ?? ''} onChange={(e) => set('state', e.target.value.toUpperCase())} />
          </label>
        </div>
        <label className="field sm:col-span-2">
          <span>Ponto de encontro</span>
          <input className="input" value={f.meeting_point ?? ''} onChange={(e) => set('meeting_point', e.target.value)} placeholder="Ex.: Portão 3 do parque" />
        </label>
        <div className="field sm:col-span-2">
          <span>Marque o ponto no mapa</span>
          <small>Toque no mapa para posicionar o pino. É assim que o grupo aparece nas buscas por proximidade.</small>
          <PointPicker
            value={point}
            fallback={fallback}
            onChange={(v) => setF((p) => ({ ...p, lat: v.lat, lng: v.lng }))}
          />
          <div className="flex gap-3">
            <button type="button" className="btn btn-ghost btn-sm" onClick={geo.request}>
              Centralizar em mim
            </button>
            {point && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setF((p) => ({ ...p, lat: null, lng: null }))}>
                Remover pino
              </button>
            )}
          </div>
        </div>
      </fieldset>

      {withSchedules && (
        <fieldset className="panel flex flex-col gap-4 p-6">
          <legend className="sr-only">Agenda fixa</legend>
          <h2 className="text-3xl">Agenda fixa</h2>
          <p className="-mt-2 text-meio-fio">Os encontros das próximas 4 semanas são criados automaticamente a partir daqui.</p>
          {schedules.map((s, i) => (
            <div key={i} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_7rem_1.4fr_auto]">
              <label className="field">
                <span>Dia</span>
                <select
                  className="input"
                  value={s.weekday}
                  onChange={(e) => setSchedules((arr) => arr.map((x, j) => (j === i ? { ...x, weekday: Number(e.target.value) } : x)))}
                >
                  {WEEKDAYS.map((d, k) => (
                    <option key={d} value={k}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Horário</span>
                <input
                  type="time"
                  className="input"
                  value={s.start_time}
                  onChange={(e) => setSchedules((arr) => arr.map((x, j) => (j === i ? { ...x, start_time: e.target.value } : x)))}
                />
              </label>
              <label className="field">
                <span>Minutos</span>
                <input
                  type="number"
                  min={10}
                  className="input"
                  value={s.duration_min}
                  onChange={(e) => setSchedules((arr) => arr.map((x, j) => (j === i ? { ...x, duration_min: Number(e.target.value) } : x)))}
                />
              </label>
              <label className="field">
                <span>Nome</span>
                <input
                  className="input"
                  value={s.title}
                  onChange={(e) => setSchedules((arr) => arr.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                />
              </label>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSchedules((arr) => arr.filter((_, j) => j !== i))}>
                Remover
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-sm self-start"
            onClick={() => setSchedules((arr) => [...arr, { weekday: 2, start_time: '19:00', duration_min: 60, title: 'Treino' }])}
          >
            Adicionar horário
          </button>
        </fieldset>
      )}

      <fieldset className="panel grid gap-5 p-6 sm:grid-cols-2">
        <legend className="sr-only">Contato e entrada</legend>
        <h2 className="text-3xl sm:col-span-2">Contato e entrada</h2>
        <label className="field">
          <span>Link do grupo de WhatsApp</span>
          <input className="input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="https://chat.whatsapp.com/…" />
          <small>Só aparece para quem já é membro.</small>
        </label>
        <label className="field">
          <span>Instagram</span>
          <input className="input" value={f.instagram ?? ''} onChange={(e) => set('instagram', e.target.value)} placeholder="@seugrupo" />
        </label>
        <label className="field">
          <span>Quem pode entrar</span>
          <select className="input" value={f.join_policy} onChange={(e) => set('join_policy', e.target.value as 'open' | 'approval')}>
            <option value="open">Qualquer pessoa, na hora</option>
            <option value="approval">Só com aprovação de um admin</option>
          </select>
        </label>
        <label className="field">
          <span>Visibilidade</span>
          <select className="input" value={f.is_public ? '1' : '0'} onChange={(e) => set('is_public', e.target.value === '1')}>
            <option value="1">Público, aparece nas buscas</option>
            <option value="0">Privado, só membros veem</option>
          </select>
        </label>
      </fieldset>

      <ErrorText>{error}</ErrorText>
      <button className="btn btn-primary self-start" disabled={busy || uploading}>
        {busy ? 'Salvando…' : submitLabel}
      </button>
    </form>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 font-medium">
      <input type="checkbox" className="h-5 w-5 accent-[#0f5b45]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
