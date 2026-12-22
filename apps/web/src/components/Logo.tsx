import { WORDMARK, type Luz } from '@partiu/shared';

/** Marca. O pingo do "i" acende na cor da hora em que a turma se encontra. */
export function Logo({ width = 100, luz = 'noite' }: { width?: number; luz?: Luz }) {
  return (
    <svg role="img" aria-label="Partiu" width={width} height={Math.round(width * WORDMARK.ratio)} viewBox={WORDMARK.viewBox} className="block">
      <path d={WORDMARK.path} fill="currentColor" />
      <circle {...WORDMARK.dot} style={{ fill: `var(--luz-${luz})` }} />
    </svg>
  );
}
