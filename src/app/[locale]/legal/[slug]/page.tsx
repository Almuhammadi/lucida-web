import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPolicy, POLICY_SLUGS, type PolicySlug } from "@/lib/policies";
import { Markdown } from "@/lib/markdown";
import { PageHero } from "@/components/site/section";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  if (!POLICY_SLUGS.includes(slug as PolicySlug)) return {};
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t(slug) };
}

export default async function LegalPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!POLICY_SLUGS.includes(slug as PolicySlug)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const text = await getPolicy(slug as PolicySlug, locale);
  return (
    <>
      <PageHero title={t(slug)} />
      <section className="container-x grid gap-12 pb-24 lg:grid-cols-[220px_1fr]">
        <nav className="flex flex-col gap-2 text-sm lg:sticky lg:top-28 lg:self-start">
          {POLICY_SLUGS.map((s) => (
            <Link key={s} href={`/legal/${s}`} className={s === slug ? "text-gold" : "text-muted hover:text-ivory"}>{t(s)}</Link>
          ))}
        </nav>
        <article className="max-w-3xl" dir={locale === "ar" && !text.match(/[؀-ۿ]/) ? "ltr" : undefined}>
          <Markdown source={text} />
        </article>
      </section>
    </>
  );
}
