'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  DEFAULT_CENTER,
  LEVELS,
  LEVEL_LABELS,
  RADIUS_OPTIONS,
  WEEKDAYS,
  friendlyError,
  searchGroups,
  type GroupSearchResult,
  type Sport,
} from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { useGeolocation } from '@/lib/useGeo';
import { EmptyState, ErrorText, GroupCard } from '@/components/ui';
import { GroupsMap } from '@/components/maps';

type Level = (typeof LEVELS)[number];

export function Explorer({ sports }: { sports: Sport[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const geo = useGeolocation();

  const sport = params.get('modalidade') ?? '';
  const q = params.get('q') ?? '';
  const level = (params.get('nivel') as Level | null) ?? null;
  const weekday = params.get('dia') ? Number(params.get('dia')) : null;
  const beginner = params.get('iniciantes') === '1';
  const womenOnly = params.get('mulheres') === '1';
  const free = params.get('gratis') === '1';
  const radius = Number(params.get('raio') ?? 25);
  const view = params.get('ver') === 'mapa' ? 'mapa' : 'lista';

  const [filtros, setFiltros] = useState(false);
  const [query, setQuery] = useState(q);
  const [results, setResults] = useState<GroupSearchResult[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.get('perto') === '1' && geo.status === 'idle') geo.request();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(patch: Record<string, string | null>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') p.delete(k);
      else p.set(k, v);
    }
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }

  useEffect(() => {
    let cancelled = false;
    setError('');
    searchGroups(supabaseBrowser(), {
      lat: geo.coords?.lat,
      lng: geo.coords?.lng,
      radiusKm: radius,
      sport: sport || null,
      level,
      weekday,
      beginner,
      womenOnly,
      free,
      query: q,
      limit: 60,
    })
      .then((r) => !cancelled && setResults(r))
      .catch((e: Error) => {
        if (cancelled) return;
        setError(friendlyError(e.message));
        setResults([]);
      });
    return () => {
      cancelled = true;
    };
  }, [geo.coords, radius, sport, level, weekday, beginner, womenOnly, free, q]);

  const center = useMemo<[number, number]>(() => {
    if (geo.coords) return [geo.coords.lat, geo.coords.lng];
    const first = results?.find((r) => r.lat != null);
    return first ? [first.lat!, first.lng!] : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];
  }, [geo.coords, results]);

  const toggle = (key: string, on: boolean) => update({ [key]: on ? null : '1' });

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside aria-label="Filtros" className="flex flex-col gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: query.trim() || null });
          }}
          className="flex gap-2"
        >
          <label htmlFor="busca" className="sr-only">
            Buscar por nome, bairro ou cidade
          </label>
          <input id="busca" className="input" placeholder="Nome, bairro ou cidade" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="btn btn-primary">Buscar</button>
        </form>
        <button type="button" className="btn btn-ghost btn-sm lg:hidden" aria-expanded={filtros} aria-controls="filtros" onClick={() => setFiltros((v) => !v)}>
          {filtros ? 'Fechar filtros' : 'Filtros e localização'}
        </button>

        <div id="filtros" className={`${filtros ? 'flex' : 'hidden'} flex-col gap-5 lg:flex`}>

        <div className="flex flex-col gap-2">
          <p className="font-semibold">Perto de mim</p>
          {geo.coords ? (
            <label className="field">
              <span className="sr-only">Raio</span>
              <select className="input" value={radius} onChange={(e) => update({ raio: e.target.value })}>
                {RADIUS_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    Até {r} km
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <button type="button" onClick={geo.request} className="btn btn-ghost btn-sm" disabled={geo.status === 'loading'}>
              {geo.status === 'loading' ? 'Localizando…' : 'Usar minha localização'}
            </button>
          )}
          {geo.status === 'denied' && (
            <p className="text-sm text-apoio">Localização bloqueada no navegador. Busque pelo bairro ou cidade.</p>
          )}
        </div>

        <label className="field">
          <span>Modalidade</span>
          <select className="input" value={sport} onChange={(e) => update({ modalidade: e.target.value || null })}>
            <option value="">Todas</option>
            {sports.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Nível</span>
          <select className="input" value={level ?? ''} onChange={(e) => update({ nivel: e.target.value || null })}>
            <option value="">Qualquer nível</option>
            {LEVELS.filter((l) => l !== 'todos').map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Dia da semana</span>
          <select className="input" value={weekday ?? ''} onChange={(e) => update({ dia: e.target.value || null })}>
            <option value="">Qualquer dia</option>
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 font-semibold">Mostrar só</legend>
          <button type="button" className="chip" aria-pressed={beginner} onClick={() => toggle('iniciantes', beginner)}>
            Aceita iniciantes
          </button>
          <button type="button" className="chip" aria-pressed={womenOnly} onClick={() => toggle('mulheres', womenOnly)}>
            Só mulheres
          </button>
          <button type="button" className="chip" aria-pressed={free} onClick={() => toggle('gratis', free)}>
            Gratuito
          </button>
        </fieldset>
        </div>
      </aside>

      <section aria-live="polite" aria-busy={results === null}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-apoio">
            {results === null ? 'Buscando grupos…' : results.length === 1 ? '1 grupo encontrado' : `${results.length} grupos encontrados`}
          </p>
          <div className="flex gap-2" role="group" aria-label="Visualização">
            <button className="chip" aria-pressed={view === 'lista'} onClick={() => update({ ver: null })}>
              Lista
            </button>
            <button className="chip" aria-pressed={view === 'mapa'} onClick={() => update({ ver: 'mapa' })}>
              Mapa
            </button>
          </div>
        </div>
        <ErrorText>{error}</ErrorText>
        {results && results.length === 0 && !error && (
          <EmptyState title="Nenhum grupo com esses filtros">
            <p className="text-apoio">Tente aumentar o raio ou tirar algum filtro. Se a sua turma ainda não está aqui, cadastre-a.</p>
            <Link href="/criar" className="btn btn-primary">
              Criar um grupo
            </Link>
          </EmptyState>
        )}
        {results && results.length > 0 && view === 'mapa' && <GroupsMap groups={results} center={center} />}
        {results && results.length > 0 && view === 'lista' && (
          <ul className="grid gap-x-10 gap-y-7 md:grid-cols-2">
            {results.map((g) => (
              <li key={g.id} className="flex">
                <GroupCard g={g} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
