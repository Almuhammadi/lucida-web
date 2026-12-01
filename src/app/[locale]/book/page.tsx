import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck } from "lucide-react";
import { getBookingSettings, getLocations, getPhoneCountries, getPriceTable, getVehicles } from "@/lib/catalog";
import { paymobEnabled } from "@/lib/paymob";
import { BookingWizard } from "@/components/site/booking-wizard";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });
  return { title: t("title"), description: t("subtitle") };
}

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function BookPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("booking");
  const [locations, vehicles, prices, countries, settings] = await Promise.all([
    getLocations(locale),
    getVehicles(locale),
    getPriceTable(),
    getPhoneCountries(),
    getBookingSettings(),
  ]);
  const card = paymobEnabled();
  return (
    <div className="container-x pb-24 pt-36">
      <h1 className="font-display text-4xl text-ivory md:text-5xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-muted">{t("subtitle")}</p>
      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ivory/70">
        {(t.raw("trust") as string[]).map((s) => <span key={s} className="flex items-center gap-2"><BadgeCheck size={15} className="text-gold" />{s}</span>)}
      </div>
      <div className="mt-10">
        <BookingWizard
          locations={locations}
          vehicles={vehicles}
          prices={prices}
          countries={countries}
          minHours={settings.minHoursBeforePickup}
          cardEnabled={card}
          cashEnabled={settings.allowCash || !card}
          initial={{ from: sp.from, to: sp.to, vehicle: sp.vehicle, date: sp.date }}
        />
      </div>
    </div>
  );
}
