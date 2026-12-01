import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, BadgeCheck, CarFront, Clock3, Luggage, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getBookableLocationIds, getContact, getLocations, getPopularTrips, getVehicles, LEGACY_MEDIA } from "@/lib/catalog";
import { safeImage } from "@/lib/utils";
import { QuickBook } from "@/components/site/quick-book";
import { Price } from "@/components/site/currency";
import { Cover, SectionHead } from "@/components/site/section";
import { Faq } from "@/components/site/faq";

const SERVICES = [
  { slug: "airport-transfer", img: `${LEGACY_MEDIA}/2026/06/airport-transfer-1.webp` },
  { slug: "business-transfer", img: `${LEGACY_MEDIA}/2026/06/business-transfer-1.webp` },
  { slug: "family-transfer", img: `${LEGACY_MEDIA}/2026/06/family-transfer-1.webp` },
  { slug: "special-events", img: `${LEGACY_MEDIA}/2026/06/special-events.webp` },
] as const;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [locations, vehicles, trips, bookable, contact] = await Promise.all([
    getLocations(locale),
    getVehicles(locale),
    getPopularTrips(locale),
    getBookableLocationIds(),
    getContact(),
  ]);
  const featured = locations.filter((l) => l.isFeatured).slice(0, 6);
  const why = [
    { key: "drivers", Icon: BadgeCheck },
    { key: "fleet", Icon: CarFront },
    { key: "pricing", Icon: ShieldCheck },
    { key: "trusted", Icon: Sparkles },
  ] as const;
  const how = ["route", "vehicle", "offer", "travel"] as const;
  const faq = t.raw("faq") as { q: string; a: string }[];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate flex min-h-[92vh] items-end overflow-hidden pb-16 pt-32">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${LEGACY_MEDIA}/2026/06/professional-chauffeur-service.webp`} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
        <div className="container-x">
          <p className="eyebrow">{t("home.eyebrow")}</p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl leading-[1.05] text-ivory md:text-7xl">
            {t("home.title")}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-ivory/75">{t("home.subtitle")}</p>
          <div className="mt-10">
            <QuickBook locations={locations} pickupIds={bookable} />
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ivory/70">
            {(t.raw("booking.trust") as string[]).map((s) => (
              <span key={s} className="flex items-center gap-2"><BadgeCheck size={16} className="text-gold" />{s}</span>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="container-x grid gap-12 py-24 lg:grid-cols-2 lg:items-center">
        <div className="relative">
          <Cover src={`${LEGACY_MEDIA}/2026/06/lucida-premium-transportation.webp`} alt="Lucida" className="aspect-[4/5] rounded-3xl" />
          <div className="absolute -bottom-6 end-6 rounded-2xl border border-line bg-ink-2 px-6 py-5 shadow-2xl">
            <p className="font-display text-4xl text-gold-gradient">16+</p>
            <p className="text-xs text-muted">{t("common.yearsExperience")}</p>
          </div>
        </div>
        <div>
          <SectionHead eyebrow={t("home.aboutEyebrow")} title={t("home.aboutTitle")} />
          <p className="mt-6 leading-8 text-muted">{t("home.aboutBody")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/about" className="btn-ghost">{t("common.learnMore")}</Link>
            <a href={`tel:${contact.phone}`} className="btn-gold" dir="ltr">{contact.phone}</a>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="border-y border-line bg-ink-2 py-24">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead eyebrow={t("home.destinationsEyebrow")} title={t("home.destinationsTitle")} />
            <Link href="/destinations" className="btn-ghost">{t("nav.destinations")} <ArrowRight size={16} className="rtl:rotate-180" /></Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((l) => (
              <Link key={l.id} href={`/book?to=${l.id}`} className="group relative block overflow-hidden rounded-2xl">
                <Cover src={safeImage(l.imageUrl)} alt={l.name} className="aspect-[4/3]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <h3 className="font-display text-2xl text-ivory">{l.name}</h3>
                  <p className="mt-1 text-sm text-ivory/70">{t("home.destinationCta", { name: l.name })}</p>
                  <span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-gold">
                    {t("common.bookTransfer")} <ArrowRight size={14} className="transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Popular trips */}
      <section className="container-x py-24">
        <SectionHead eyebrow={t("home.tripsEyebrow")} title={t("home.tripsTitle")} />
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <Link
              key={`${trip.from.id}-${trip.to.id}`}
              href={`/book?from=${trip.from.id}&to=${trip.to.id}&vehicle=${trip.vehicle.id}`}
              className="card group flex flex-col p-6 transition hover:border-gold/60"
            >
              <p className="text-xs uppercase tracking-widest text-muted">{trip.vehicle.name}</p>
              <h3 className="mt-3 flex items-center gap-3 font-display text-2xl text-ivory">
                {trip.from.name} <ArrowRight size={18} className="text-gold rtl:rotate-180" /> {trip.to.name}
              </h3>
              <div className="mt-4 flex gap-4 text-sm text-muted">
                <span className="flex items-center gap-1.5"><Users size={15} />{trip.vehicle.maxPassengers}</span>
                <span className="flex items-center gap-1.5"><Luggage size={15} />{trip.vehicle.maxLuggage}</span>
              </div>
              <div className="mt-6 flex items-end justify-between border-t border-line pt-5">
                <div>
                  <p className="text-xs text-muted">{t("common.from")}</p>
                  <Price usd={trip.priceUsd} className="font-display text-3xl text-gold" />
                </div>
                <span className="btn-gold !px-4 !py-2">{t("common.bookNow")}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Fleet */}
      <section className="border-y border-line bg-ink-2 py-24">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHead eyebrow={t("home.fleetEyebrow")} title={t("home.fleetTitle")} />
            <Link href="/fleet" className="btn-ghost">{t("nav.fleet")} <ArrowRight size={16} className="rtl:rotate-180" /></Link>
          </div>
          <div className="mt-12 flex snap-x gap-5 overflow-x-auto pb-4 [scrollbar-width:thin]">
            {vehicles.map((v) => (
              <div key={v.id} className="card group w-[290px] shrink-0 snap-start overflow-hidden">
                <Cover src={safeImage(v.imageUrl)} alt={v.name} className="aspect-[16/10] bg-ivory/5" />
                <div className="p-5">
                  <h3 className="font-display text-lg text-ivory">{v.name}</h3>
                  <p className="mt-1 text-sm text-muted">{v.tagline}</p>
                  <div className="mt-4 flex gap-4 text-sm text-ivory/80">
                    <span className="flex items-center gap-1.5"><Users size={15} className="text-gold" />{t("common.passengers", { count: v.maxPassengers })}</span>
                    <span className="flex items-center gap-1.5"><Luggage size={15} className="text-gold" />{t("common.bags", { count: v.maxLuggage })}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="container-x py-24">
        <SectionHead eyebrow={t("home.servicesEyebrow")} title={t("home.servicesTitle")} />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {SERVICES.map((s) => (
            <Link key={s.slug} href={`/services/${s.slug}`} className="group card grid overflow-hidden sm:grid-cols-[200px_1fr]">
              <Cover src={s.img} alt={t(`services.${s.slug}.name`)} className="aspect-[16/10] sm:aspect-auto sm:h-full" />
              <div className="p-6">
                <h3 className="font-display text-xl text-ivory">{t(`services.${s.slug}.name`)}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{t(`services.${s.slug}.short`)}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm text-gold">{t("common.learnMore")} <ArrowRight size={14} className="rtl:rotate-180" /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Why */}
      <section className="border-y border-line bg-ink-2 py-24">
        <div className="container-x">
          <SectionHead eyebrow={t("home.whyEyebrow")} title={t("home.whyTitle")} center />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {why.map(({ key, Icon }) => (
              <div key={key} className="card p-7">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold/10 text-gold"><Icon size={22} /></span>
                <h3 className="mt-5 font-display text-lg text-ivory">{t(`why.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{t(`why.${key}.text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-x py-24">
        <SectionHead eyebrow={t("home.howEyebrow")} title={t("home.howTitle")} center />
        <ol className="mt-14 grid gap-8 md:grid-cols-4">
          {how.map((k, i) => (
            <li key={k} className="relative text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold/50 font-display text-xl text-gold">{i + 1}</span>
              <h3 className="mt-5 font-display text-lg text-ivory">{t(`how.${k}.title`)}</h3>
              <p className="mt-2 text-sm text-muted">{t(`how.${k}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ + CTA */}
      <section className="container-x grid gap-12 pb-24 lg:grid-cols-2">
        <div>
          <SectionHead eyebrow="FAQ" title={t("common.faq")} />
          <div className="mt-10"><Faq items={faq} /></div>
        </div>
        <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-[#2a2210] via-ink-2 to-ink p-10 lg:p-14">
          <Clock3 className="text-gold" size={32} />
          <h2 className="mt-6 font-display text-4xl leading-tight text-ivory">{t("home.ctaTitle")}</h2>
          <p className="mt-4 leading-7 text-muted">{t("home.ctaBody")}</p>
          <Link href="/book" className="btn-gold mt-8">{t("common.bookNow")} <ArrowRight size={16} className="rtl:rotate-180" /></Link>
        </div>
      </section>
    </>
  );
}
