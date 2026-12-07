import Link from 'next/link';
import {
  LEVEL_LABELS,
  formatDistance,
  formatMembers,
  formatRelativeDay,
  formatWeekdays,
  initials,
  type GroupSearchResult,
} from '@partiu/shared';

export function Avatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-quadra-claro font-semibold text-quadra"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
}

export function GroupCard({ g }: { g: GroupSearchResult }) {
  return (
    <Link
      href={`/g/${g.slug}`}
      className="group panel flex w-full flex-col gap-3 p-5 transition-colors hover:border-asfalto"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-concreto text-2xl" aria-hidden>
          {g.sport_emoji}
        </span>
        <div className="min-w-0">
          <h3 className="text-2xl group-hover:text-quadra">{g.name}</h3>
          <p className="text-[0.95rem] text-meio-fio">
            {g.sport_name} em {g.neighborhood ? `${g.neighborhood}, ` : ''}
            {g.city}
            {g.distance_km != null && <> ({formatDistance(g.distance_km)})</>}
          </p>
        </div>
      </div>
      {g.description && <p className="line-clamp-2 text-[0.97rem]">{g.description}</p>}
      <div className="flex flex-wrap gap-1.5">
        <span className="tag">{LEVEL_LABELS[g.level]}</span>
        {g.beginner_friendly && <span className="tag">Aceita iniciantes</span>}
        {g.women_only && <span className="tag">Só mulheres</span>}
        {!g.is_free && <span className="tag">Pago</span>}
        {g.verified && <span className="tag bg-quadra-claro text-quadra">Verificado</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-linha pt-3 text-sm">
        <span className="font-semibold">
          {g.next_event_at ? <>Próximo: {formatRelativeDay(g.next_event_at)}</> : g.weekdays?.length ? formatWeekdays(g.weekdays) : 'Sem agenda fixa'}
        </span>
        <span className="text-meio-fio">{g.is_claimed ? formatMembers(g.member_count) : 'Perfil não reivindicado'}</span>
      </div>
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="panel flex flex-col items-start gap-3 p-8">
      <h3 className="text-2xl">{title}</h3>
      {children}
    </div>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-alerta">
      {children}
    </p>
  );
}
