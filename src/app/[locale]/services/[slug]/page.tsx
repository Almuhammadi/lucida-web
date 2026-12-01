import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getBookableLocationIds, getLocations, LEGACY_MEDIA } from "@/lib/catalog";
import { PageHero, SectionHead, Cover } from "@/components/site/section";
import { QuickBook } from "@/components/site/quick-book";
import { Faq } from "@/components/site/faq";

const SLUGS = ["airport-transfer", "business-transfer", "family-transfer", "special-events"] as const;
const IMAGES: Record<string, string> = {
  "airport-transfer": `${LEGACY_MEDIA}/2026/06/airport-transfer-1.webp`,
  "business-transfer": `${LEGACY_MEDIA}/2026/06/business-transfer-1.webp`,
  "family-transfer": `${LEGACY_MEDIA}/2026/06/family-transfer-1.webp`,
  "special-events": `${LEGACY_MEDIA}/2026/06/special-events.webp`,
};

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  if (!SLUGS.includes(slug as (typeof SLUGS)[number])) return {};
  const t = await getTranslations({ locale, namespace: `services.${slug}` });
  return { title: t("title"), description: t("short") };
}

export default async function ServicePage({ params }: Props) {
  const { locale, slug } = await params;
  if (!SLUGS.includes(slug as (typeof SLUGS)[number])) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  const [locations, bookable] = await Promise.all([getLocations(locale), getBookableLocationIds()]);
  const k = `services.${slug}`;
  const bullets = t.raw(`${k}.bullets`) as string[];
  const about = t.raw(`${k}.about`) as string[];
  const faq = t.raw(`${k}.faq`) as { q: string; a: string }[];
  const steps = t.raw("services.steps") as string[];

  return (
    <>
      <PageHero eyebrow={t("nav.services")} title={t(`${k}.title`)} subtitle={t(`${k}.intro`)} image={IMAGES[slug]} />
      <section className="container-x -mt-4 pb-16">
        <QuickBook locations={locations} pickupIds={bookable} />
      </section>
      <section className="container-x grid gap-12 py-16 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHead eyebrow={t(`${k}.name`)} title={t(`${k}.aboutTitle`)} />
          {about.map((p, i) => <p key={i} className="mt-5 leading-8 text-muted">{p}</p>)}
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {bullets.map((b) => (
              <li key={b} className="flex items-center gap-3 text-ivory/90"><span className="grid h-6 w-6 place-items-center rounded-full bg-gold/15 text-gold"><Check size={14} /></span>{b}</li>
            ))}
          </ul>
        </div>
        <Cover src={IMAGES[slug]} alt={t(`${k}.name`)} className="aspect-[4/3] rounded-3xl" />
      </section>
      <section className="border-y border-line bg-ink-2 py-20">
        <div className="container-x">
          <SectionHead eyebrow={t("home.howEyebrow")} title={t("home.howTitle")} center />
          <ol className="mt-12 grid gap-6 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s} className="card p-6 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-gold/50 font-display text-lg text-gold">{i + 1}</span>
                <p className="mt-4 font-medium text-ivory">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="container-x grid gap-12 py-20 lg:grid-cols-2">
        <div>
          <SectionHead eyebrow="FAQ" title={t("common.faq")} />
          <div className="mt-10"><Faq items={faq} /></div>
        </div>
        <div className="flex flex-col justify-center rounded-3xl border border-gold/30 bg-gradient-to-br from-[#2a2210] via-ink-2 to-ink p-10">
          <p className="text-lg leading-8 text-ivory/85">{t(`${k}.closing`)}</p>
          <Link href="/book" className="btn-gold mt-8 self-start">{t("common.bookNow")} <ArrowRight size={16} className="rtl:rotate-180" /></Link>
        </div>
      </section>
    </>
  );
}
