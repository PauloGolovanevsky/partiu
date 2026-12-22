import Link from 'next/link';
import {
  formatDistance,
  formatMembers,
  formatRelativeDay,
  formatWeekdays,
  initials,
  luzDe,
  type GroupSearchResult,
  type Luz,
} from '@partiu/shared';
import { SportIcon } from './Icon';

export function Avatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-apoio font-bold text-fundo"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
}

export const MarcaLuz = ({ luz }: { luz: Luz }) => <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: `var(--luz-${luz})` }} />;

/** Capa do grupo ou, na falta dela, a foto da luz em que ele treina. */
export const fotoDe = (url: string | null | undefined, luz: Luz) => url || `/fotos/${luz}.jpg`;

/** Altura do assunto em cada foto padrão, para o recorte largo. */
export const recorteDe = (url: string | null | undefined, luz: Luz) => ({ objectPosition: url ? '50% 40%' : luz === 'noite' ? '50% 26%' : '50% 45%' });

export function GroupCard({ g }: { g: GroupSearchResult }) {
  const luz = g.next_event_at ? luzDe(g.next_event_at) : 'dia';
  return (
    <Link href={`/g/${g.slug}`} className="group flex w-full items-center gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fotoDe(g.cover_url, luz)} alt="" width={112} height={112} loading="lazy" className="h-28 w-28 shrink-0 rounded-lg object-cover" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-xl leading-tight font-titulo group-hover:underline">{g.name}</span>
        <span className="flex items-center gap-2">
          {g.next_event_at && <MarcaLuz luz={luz} />}
          {g.next_event_at ? formatRelativeDay(g.next_event_at) : g.weekdays?.length ? formatWeekdays(g.weekdays) : 'Sem horário fixo'}
        </span>
        <span className="flex items-start gap-1.5 text-[0.95rem] text-apoio">
          <SportIcon slug={g.sport_slug} size={18} className="mt-0.5" />
          {[g.neighborhood || g.city, formatDistance(g.distance_km), g.is_claimed && formatMembers(g.member_count)].filter(Boolean).join(', ')}
        </span>
      </span>
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex max-w-lg flex-col items-start gap-4 py-6">
      <h3 className="text-3xl">{title}</h3>
      {children}
    </div>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="font-semibold text-erro">
      {children}
    </p>
  );
}
