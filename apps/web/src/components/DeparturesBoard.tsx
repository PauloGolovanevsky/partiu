import Link from 'next/link';

export type Departure = {
  id: string;
  starts_at: string;
  title: string;
  meeting_point: string | null;
  going_count: number;
  group: { name: string; slug: string | null; neighborhood: string | null; city: string; sport: { emoji: string } | null } | null;
};

const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const dayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' });
const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

function dayLabel(iso: string) {
  const k = keyFmt.format(new Date(iso));
  if (k === keyFmt.format(new Date())) return 'hoje';
  if (k === keyFmt.format(new Date(Date.now() + 86_400_000))) return 'amanhã';
  return dayFmt.format(new Date(iso)).replace('.', '');
}

/** Peça de assinatura: as próximas saídas da cidade, como um painel de partidas. */
export function DeparturesBoard({ items }: { items: Departure[] }) {
  return (
    <section className="board overflow-hidden" aria-labelledby="board-title">
      <div className="flex items-baseline justify-between px-5 pb-3 pt-4">
        <h2 id="board-title" className="text-2xl text-white">
          Próximas saídas
        </h2>
        <span className="flex items-center gap-2 text-sm text-white/60">
          <span className="h-2 w-2 rounded-full bg-faixa" aria-hidden /> ao vivo
        </span>
      </div>
      {items.length === 0 ? (
        <p className="border-t border-[#343a3f] px-5 py-6 font-sans text-white/70">Nenhum encontro marcado para os próximos dias.</p>
      ) : (
        <ol>
          {items.map((d) => (
            <li key={d.id}>
              <Link href={d.group?.slug ? `/g/${d.group.slug}` : '#'} className="board-row hover:bg-white/5">
                <span className="board-time">
                  {timeFmt.format(new Date(d.starts_at))}
                  <span className="block text-xs font-semibold text-white/50">{dayLabel(d.starts_at)}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xl font-semibold text-white">
                    <span aria-hidden>{d.group?.sport?.emoji} </span>
                    {d.group?.name}
                  </span>
                  <span className="block truncate font-sans text-sm text-white/60">
                    {d.meeting_point || d.group?.neighborhood || d.group?.city}
                  </span>
                </span>
                <span className="text-right font-sans text-sm text-white/70">
                  {d.going_count > 0 ? `${d.going_count} vão` : 'embarque livre'}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
