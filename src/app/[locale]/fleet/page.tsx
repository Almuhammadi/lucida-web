import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Luggage, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getVehicles } from "@/lib/catalog";
import { safeImage } from "@/lib/utils";
import { PageHero, Cover } from "@/components/site/section";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "fleet" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function FleetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const vehicles = await getVehicles(locale);
  return (
    <>
      <PageHero eyebrow={t("home.fleetEyebrow")} title={t("fleet.title")} subtitle={t("fleet.subtitle")} />
      <section className="container-x grid gap-6 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((v) => (
          <div key={v.id} className="card group flex flex-col overflow-hidden">
            <Cover src={safeImage(v.imageUrl)} alt={v.name} className="aspect-[16/10] bg-ivory/5" />
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs uppercase tracking-widest text-gold">{v.category}</p>
              <h2 className="mt-2 font-display text-2xl text-ivory">{v.name}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{v.tagline}</p>
              <div className="mt-5 flex gap-5 text-sm text-ivory/85">
                <span className="flex items-center gap-1.5"><Users size={16} className="text-gold" />{t("common.passengers", { count: v.maxPassengers })}</span>
                <span className="flex items-center gap-1.5"><Luggage size={16} className="text-gold" />{t("common.bags", { count: v.maxLuggage })}</span>
              </div>
              <Link href={`/book?vehicle=${v.id}`} className="btn-ghost mt-6 self-start">{t("common.bookNow")} <ArrowRight size={14} className="rtl:rotate-180" /></Link>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
