export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex flex-col leading-none ${className}`} dir="ltr">
      <span className="font-display text-2xl font-semibold tracking-[0.18em] text-gold-gradient">LUCIDA</span>
      <span className="mt-1 text-[0.6rem] font-medium uppercase tracking-[0.42em] text-muted">Travel Egypt</span>
    </span>
  );
}
