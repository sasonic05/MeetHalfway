/** Two paths converging on a shared centre. */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="var(--brand)" />
      <path d="M10 44 C 18 44, 22 36, 32 32" stroke="white" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M54 44 C 46 44, 42 36, 32 32" stroke="white" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.75" />
      <path d="M32 12 V 32" stroke="white" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      <circle cx="32" cy="32" r="6.5" fill="var(--accent)" stroke="white" strokeWidth="3" />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight text-[var(--ink)]">
      <LogoMark size={size} />
      <span>Meet Halfway</span>
    </span>
  );
}
