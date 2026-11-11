
export function LogoMark({
  size = 32,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      src="/meet-halfway/public/meet-halfway-logo-transparent (4) (1).png"
      width={size}
      height={size}
      className={className}
      alt="Meet Halfway"
    />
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

