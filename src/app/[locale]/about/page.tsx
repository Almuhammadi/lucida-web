import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Eye, Target } from "lucide-react";
import { LEGACY_MEDIA } from "@/lib/catalog";
import { PageHero, SectionHead, Cover } from "@/components/site/section";
import { Faq } from "@/components/site/faq";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: t("about.title"), description: t("home.aboutBody").slice(0, 160) };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const why = ["drivers", "fleet", "pricing", "trusted"] as const;
  const blocks = [
    { Icon: Target, title: t("about.missionTitle"), text: t("about.mission"), points: t.raw("about.missionPoints") as string[] },
    { Icon: Eye, title: t("about.visionTitle"), text: t("about.vision"), points: t.raw("about.visionPoints") as string[] },
  ];
  return (
    <>
      <PageHero eyebrow={t("home.aboutEyebrow")} title={t("about.title")} subtitle={t("home.aboutTitle")} image={`${LEGACY_MEDIA}/2026/06/lucida-premium-transportation.webp`} />
      <section className="container-x grid gap-12 py-20 lg:grid-cols-2 lg:items-center">
        <Cover src={`${LEGACY_MEDIA}/2026/06/professional-chauffeur-service.webp`} alt="Lucida" className="aspect-[4/3] rounded-3xl" />
        <div>
          <SectionHead eyebrow="Lucida" title={t("home.aboutTitle")} />
          <p className="mt-6 leading-8 text-muted">{t("home.aboutBody")}</p>
        </div>
      </section>
      <section className="border-y border-line bg-ink-2 py-20">
        <div className="container-x grid gap-6 lg:grid-cols-2">
          {blocks.map(({ Icon, title, text, points }) => (
            <div key={title} className="card p-8 lg:p-10">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold/10 text-gold"><Icon size={22} /></span>
              <h2 className="mt-5 font-display text-3xl text-ivory">{title}</h2>
              <p className="mt-4 leading-8 text-muted">{text}</p>
              <ul className="mt-6 space-y-3">
                {points.map((p) => <li key={p} className="flex items-center gap-3 text-ivory/90"><Check size={16} className="text-gold" />{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="container-x py-20">
        <SectionHead eyebrow={t("home.whyEyebrow")} title={t("home.whyTitle")} center />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {why.map((k) => (
            <div key={k} className="card p-7">
              <h3 className="font-display text-lg text-ivory">{t(`why.${k}.title`)}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{t(`why.${k}.text`)}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container-x max-w-3xl pb-24">
        <SectionHead eyebrow="FAQ" title={t("common.faq")} center />
        <div className="mt-10"><Faq items={t.raw("faq") as { q: string; a: string }[]} /></div>
      </section>
    </>
  );
}
