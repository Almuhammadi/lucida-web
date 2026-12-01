import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { getContact } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { waLink } from "@/lib/utils";
import { paymobEnabled } from "@/lib/paymob";
import { PayButton } from "@/components/site/pay-button";

export const metadata = { robots: { index: false } };

type Props = { params: Promise<{ locale: string; reference: string }> };

export default async function ConfirmationPage({ params }: Props) {
  const { locale, reference } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const b = await db.booking.findUnique({ where: { reference } });
  if (!b) notFound();
  const contact = await getContact();
  const paid = b.paymentStatus === "PAID";
  const awaitingCard = b.paymentMethod === "CARD" && !paid;
  const when = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : locale, {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(b.pickupAt);
  const rows: [string, string][] = [
    [t("booking.pickup"), b.fromName],
    [t("booking.dropoff"), b.toName],
    [t("booking.date"), when],
    [t("booking.chooseVehicle"), b.vehicleName],
    [t("booking.passengersLabel"), `${b.passengers} · ${t("booking.luggageLabel")} ${b.luggage}`],
    [t("booking.total"), formatMoney(Number(b.chargeAmount), b.chargeCurrency, locale)],
  ];

  return (
    <div className="container-x max-w-3xl pb-24 pt-36">
      <div className="card p-8 md:p-12">
        {awaitingCard ? <Clock className="text-gold" size={44} /> : <CheckCircle2 className="text-gold" size={44} />}
        <h1 className="mt-6 font-display text-4xl text-ivory">{paid ? t("confirmation.paidTitle") : t("confirmation.title")}</h1>
        <p className="mt-4 leading-7 text-muted">{t("confirmation.body", { email: b.customerEmail })}</p>
        <div className="mt-8 rounded-2xl border border-gold/30 bg-gold/5 p-5">
          <p className="text-xs text-muted">{t("confirmation.reference")}</p>
          <p className="mt-1 font-display text-3xl tracking-wider text-gold" dir="ltr">{b.reference}</p>
        </div>
        <dl className="mt-8 divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3 text-sm">
              <dt className="text-muted">{k}</dt>
              <dd className="text-end text-ivory">{v}</dd>
            </div>
          ))}
        </dl>
        {awaitingCard && (
          <div className="mt-8 rounded-2xl border border-line p-5">
            <p className="text-sm text-ivory">{t("confirmation.pending")}</p>
            {paymobEnabled() && <div className="mt-4"><PayButton reference={b.reference} label={t("confirmation.payNow")} /></div>}
          </div>
        )}
        <a href={waLink(contact.whatsapp, `Lucida booking ${b.reference}`)} target="_blank" rel="noreferrer" className="btn-ghost mt-8">
          <MessageCircle size={16} /> {t("common.whatsapp")}
        </a>
      </div>
    </div>
  );
}
