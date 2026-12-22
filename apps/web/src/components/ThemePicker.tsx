'use client';

import { useEffect, useState } from 'react';
import { TEMA_KEY } from '@/lib/tema';

const TEMAS = [
  ['escuro', 'Escuro'],
  ['claro', 'Claro'],
  ['sistema', 'Automático'],
] as const;
type Tema = (typeof TEMAS)[number][0];

export function ThemePicker() {
  const [tema, setTema] = useState<Tema>('escuro');

  useEffect(() => {
    const t = document.documentElement.dataset.tema;
    if (t === 'claro' || t === 'sistema') setTema(t);
  }, []);

  function choose(t: Tema) {
    setTema(t);
    document.documentElement.dataset.tema = t;
    try {
      localStorage.setItem(TEMA_KEY, t);
    } catch {
      // navegação privada: vale só nesta visita
    }
  }

  return (
    <label className="flex flex-col gap-2">
      <span className="font-semibold">Tema</span>
      <select className="input" value={tema} onChange={(e) => choose(e.target.value as Tema)}>
        {TEMAS.map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
