'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Sport } from '@partiu/shared';

export function HomeSearch({ sports }: { sports: Sport[] }) {
  const router = useRouter();
  const [sport, setSport] = useState('');
  const [q, setQ] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (sport) p.set('modalidade', sport);
    if (q.trim()) p.set('q', q.trim());
    p.set('perto', '1');
    router.push(`/explorar?${p.toString()}`);
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-2 rounded-2xl border border-linha bg-papel p-2 sm:flex-row">
      <label className="sr-only" htmlFor="home-sport">
        Modalidade
      </label>
      <select id="home-sport" value={sport} onChange={(e) => setSport(e.target.value)} className="input border-0 sm:w-52">
        <option value="">Qualquer modalidade</option>
        {sports.map((s) => (
          <option key={s.id} value={s.slug}>
            {s.name}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="home-q">
        Bairro, cidade ou nome do grupo
      </label>
      <input
        id="home-q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Bairro, cidade ou nome do grupo"
        className="input flex-1 border-0"
      />
      <button className="btn btn-primary">Buscar grupos</button>
    </form>
  );
}
