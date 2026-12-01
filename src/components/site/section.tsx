import { cn } from "@/lib/utils";

export function SectionHead({ eyebrow, title, center, className }: { eyebrow: string; title: string; center?: boolean; className?: string }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 font-display text-3xl leading-tight text-ivory md:text-5xl">{title}</h2>
    </div>
  );
}

/** Image with a branded gradient fallback when the source is missing or broken. */
export function Cover({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-ink-3 via-ink-2 to-[#2a2210]", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-display text-4xl text-gold/30">{alt.slice(0, 1)}</span>
        </div>
      )}
    </div>
  );
}

export function PageHero({ eyebrow, title, subtitle, image }: { eyebrow?: string; title: string; subtitle?: string; image?: string | null }) {
  return (
    <section className="relative isolate overflow-hidden pb-16 pt-40">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40" />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/80 to-ink/40" />
      <div className="container-x">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-4 max-w-4xl font-display text-4xl leading-tight text-ivory md:text-6xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-lg leading-8 text-ivory/70">{subtitle}</p>}
      </div>
    </section>
  );
}
