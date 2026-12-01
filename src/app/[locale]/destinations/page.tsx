import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getBookableLocationIds, getLocations } from "@/lib/catalog";
import { safeImage } from "@/lib/utils";
import { PageHero, Cover } from "@/components/site/section";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "destinations" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function DestinationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [locations, bookable] = await Promise.all([getLocations(locale), getBookableLocationIds()]);
  const priced = new Set(bookable);
  const regions = [...new Set(locations.map((l) => l.region))];
  return (
    <>
      <PageHero eyebrow={t("home.destinationsEyebrow")} title={t("destinations.title")} subtitle={t("destinations.subtitle")} />
      <div className="container-x space-y-16 pb-24">
        {regions.map((region) => (
          <section key={region}>
            <h2 className="font-display text-3xl text-ivory">{t.has(`regions.${region}`) ? t(`regions.${region}`) : region}</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {locations.filter((l) => l.region === region).map((l) => (
                <Link key={l.id} href={priced.has(l.id) ? `/book?to=${l.id}` : "/contact"} className="group card overflow-hidden">
                  <Cover src={safeImage(l.imageUrl)} alt={l.name} className="aspect-[4/3]" />
                  <div className="p-5">
                    <h3 className="font-display text-lg text-ivory">{l.name}</h3>
                    <p className="mt-1 text-sm text-muted">{t("destinations.describe", { name: l.name })}</p>
                    <span className="mt-3 inline-flex items-center gap-2 text-sm text-gold">
                      {priced.has(l.id) ? t("common.bookTransfer") : t("common.requestRide")} <ArrowRight size={14} className="rtl:rotate-180" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
