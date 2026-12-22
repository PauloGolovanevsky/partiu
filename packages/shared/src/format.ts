import { WEEKDAYS, WEEKDAYS_SHORT } from './constants';
import { luzDaHora, type Luz } from './design';

const TZ = 'America/Sao_Paulo';

export function formatEventDate(iso: string, timeZone = TZ): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', timeZone }).format(d);
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone }).format(d);
  return `${capitalize(date.replace(/\./g, ''))}, ${time}`;
}

export function formatRelativeDay(iso: string, timeZone = TZ): string {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const target = fmt.format(new Date(iso));
  const today = fmt.format(new Date());
  const tomorrow = fmt.format(new Date(Date.now() + 86_400_000));
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(iso));
  if (target === today) return `Hoje, ${time}`;
  if (target === tomorrow) return `Amanhã, ${time}`;
  return formatEventDate(iso, timeZone);
}

export function formatTime(t: string): string {
  return t.slice(0, 5);
}

export function formatWeekdays(days: number[] | null | undefined): string {
  if (!days || days.length === 0) return '';
  if (days.length === 1) return WEEKDAYS[days[0]];
  return days.map((d) => WEEKDAYS_SHORT[d]).join(', ');
}

export function formatDistance(km: number | null | undefined): string {
  if (km == null) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
}

export function formatMembers(n: number): string {
  return n === 1 ? '1 membro' : `${n.toLocaleString('pt-BR')} membros`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function normalizeInstagram(handle: string | null | undefined): string | null {
  if (!handle) return null;
  const h = handle.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/$/, '');
  return h || null;
}

/** Link de Google Maps para o ponto de encontro. */
export function mapsUrl(lat: number | null, lng: number | null, label?: string | null): string | null {
  if (lat != null && lng != null) return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  if (label) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label)}`;
  return null;
}

const dayKeyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const clockFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });

/** Dia no fuso do Brasil, como AAAA-MM-DD. */
export const dayKey = (d: string | Date): string => dayKeyFmt.format(new Date(d));

/** "19:30" */
export const formatClock = (iso: string): string => clockFmt.format(new Date(iso));

/** Hora decimal no fuso do Brasil: 19:30 → 19.5 */
export function hourOf(iso: string): number {
  const [h, m] = formatClock(iso).split(':').map(Number);
  return (h % 24) + m / 60;
}

export const luzDe = (iso: string): Luz => luzDaHora(hourOf(iso));

/** Quando é, em palavras, para acompanhar a hora em destaque: "Hoje à noite", "Amanhã cedo", "Quinta à tarde". */
export function formatDayPart(iso: string): string {
  const key = dayKey(iso);
  const h = hourOf(iso);
  const part = h < 5 ? 'de madrugada' : h < 8 ? 'cedo' : h < 12 ? 'de manhã' : h < 18 ? 'à tarde' : 'à noite';
  if (key === dayKey(new Date())) return `Hoje ${part}`;
  if (key === dayKey(new Date(Date.now() + 86_400_000))) return `Amanhã ${part}`;
  const [y, m, d] = key.split('-').map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()]} ${part}`;
}
