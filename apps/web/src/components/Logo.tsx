/** Marca provisória: o nome em condensada com uma faixa de pista sob o "P". */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-end gap-1.5 font-display text-[1.75rem] font-extrabold leading-none tracking-tight">
      <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden className="mb-[3px]">
        <path d="M2 24 L9 2 H13 L20 24" fill="none" stroke={light ? '#fff' : '#22272b'} strokeWidth="3" strokeLinejoin="round" />
        <path d="M11 6 V9 M11 13 V16 M11 20 V23" stroke="#f5c518" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className={light ? 'text-white' : 'text-asfalto'}>Partiu</span>
    </span>
  );
}
