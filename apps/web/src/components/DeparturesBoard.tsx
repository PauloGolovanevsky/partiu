import Link from 'next/link';
import { formatClock, formatDayPart, luzDe } from '@partiu/shared';
import { MarcaLuz } from './ui';
import { SportIcon } from './Icon';

export type Departure = {
  id: string;
  starts_at: string;
  title: string;
  meeting_point: string | null;
  going_count: number;
  group: { name: string; slug: string | null; neighborhood: string | null; city: string; sport: { slug: string } | null } | null;
};

/** As próximas saídas da cidade: a hora grande, a cor da luz e quem vai. */
export function DeparturesBoard({ items }: { items: Departure[] }) {
  if (items.length === 0) return <p className="mt-6 text-apoio">Nenhum encontro marcado para os próximos dias.</p>;
  return (
    <ol className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
      {items.map((d) => (
        <li key={d.id}>
          <Link href={d.group?.slug ? `/g/${d.group.slug}` : '/explorar'} className="group flex items-center gap-4">
            <span className="numero w-[8rem] shrink-0 text-5xl md:w-[10.5rem] md:text-6xl">{formatClock(d.starts_at)}</span>
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-[0.95rem]">
                <MarcaLuz luz={luzDe(d.starts_at)} /> {formatDayPart(d.starts_at)}
              </span>
              <span className="block truncate text-xl font-titulo group-hover:underline">{d.group?.name}</span>
              <span className="flex items-center gap-1.5 text-[0.95rem] text-apoio">
                <SportIcon slug={d.group?.sport?.slug} size={18} />
                <span className="truncate">{d.meeting_point || d.group?.neighborhood || d.group?.city}</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
