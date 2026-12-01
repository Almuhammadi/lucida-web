import Image from "next/image";

/** Brand logo. `onLight` swaps the white wordmark for a dark one so it stays readable on light backgrounds. */
export function Logo({ className = "", onLight = false, height = 56 }: { className?: string; onLight?: boolean; height?: number }) {
  const w = Math.round((height * 1361) / 839);
  return (
    <Image
      src={onLight ? "/brand/logo-full-onlight.png" : "/brand/logo-full.png"}
      alt="Lucida Travel Services & Luxury Limo"
      width={w}
      height={height}
      priority
      className={className}
    />
  );
}
