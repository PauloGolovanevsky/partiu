import { ICONS, sportIcon, type IconName } from '@partiu/shared';

/** Ícone de traço único na cor do texto. */
export function Icon({ name, size = 24, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" aria-hidden className={`inline-block shrink-0 ${className}`}>
      <path d={ICONS[name]} />
    </svg>
  );
}

export const SportIcon = ({ slug, ...p }: { slug?: string | null; size?: number; className?: string }) => <Icon name={sportIcon(slug)} {...p} />;
