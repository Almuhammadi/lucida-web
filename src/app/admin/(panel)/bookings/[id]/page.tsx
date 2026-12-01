import { notFound } from "next/navigation";
import { BookingStatus, PaymentStatus } from "@prisma/client";
import { MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { waLink } from "@/lib/utils";
import { Badge, PageTitle } from "@/components/admin/ui";
import { updateBooking } from "../actions";

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await db.booking.findUnique({ where: { id }, include: { payments: { orderBy: { createdAt: "desc" } } } });
  if (!b) notFound();
  const pickup = b.pickupAt.toLocaleString("en-GB", { timeZone: "Africa/Cairo", dateStyle: "full", timeStyle: "short" });
  const info: [string, React.ReactNode][] = [
    ["Customer", b.customerName],
    ["Email", <a key="e" href={`mailto:${b.customerEmail}`} className="text-gold">{b.customerEmail}</a>],
    ["Phone", <span key="p" dir="ltr">{b.phoneCountry} {b.phone}</span>],
    ["Language", b.locale.toUpperCase()],
    ["Route", `${b.fromName} → ${b.toName}`],
    ["Vehicle", b.vehicleName],
    ["Pickup (Cairo time)", pickup],
    ["Passengers / luggage", `${b.passengers} / ${b.luggage}`],
    ["Flight", b.flightNumber ?? "—"],
    ["Pickup address", b.pickupAddress ?? "—"],
    ["Customer notes", b.notes ?? "—"],
    ["Price", `$${Number(b.priceUsd).toFixed(2)} base · shown ${formatMoney(Number(b.displayAmount), b.displayCurrency)} · charge ${formatMoney(Number(b.chargeAmount), b.chargeCurrency)} (${b.paymentMethod.toLowerCase()})`],
    ["Created", b.createdAt.toLocaleString("en-GB", { timeZone: "Africa/Cairo" })],
  ];
  const msg = b.driverName
    ? `Hello ${b.customerName}, your Lucida driver for ${b.reference} is ${b.driverName}${b.driverPhone ? ` (${b.driverPhone})` : ""}. Pickup: ${pickup}.`
    : `Hello ${b.customerName}, this is Lucida about your booking ${b.reference}.`;
  return (
    <>
      <PageTitle title={b.reference}>
        <div className="flex gap-2"><Badge value={b.status} /><Badge value={b.paymentStatus} /></div>
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="card p-6">
          <dl className="divide-y divide-line">
            {info.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-3 text-sm sm:grid-cols-[180px_1fr]">
                <dt className="text-muted">{k}</dt><dd>{v}</dd>
              </div>
            ))}
          </dl>
          <a href={waLink(`${b.phoneCountry}${b.phone}`, msg)} target="_blank" rel="noreferrer" className="btn-ghost mt-6"><MessageCircle size={16} />WhatsApp customer</a>
          {b.payments.length > 0 && (
            <div className="mt-8">
              <h3 className="font-display text-lg">Payments</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {b.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap gap-3"><Badge value={p.status} />{p.provider} · {formatMoney(Number(p.amount), p.currency)} · {p.providerRef} · {p.createdAt.toLocaleString("en-GB")}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <form action={updateBooking.bind(null, b.id)} className="card grid h-fit gap-4 p-6">
          <h3 className="font-display text-lg">Manage</h3>
          <label><span className="label">Status</span>
            <select name="status" defaultValue={b.status} className="field">{Object.values(BookingStatus).map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
          </label>
          <label><span className="label">Payment</span>
            <select name="paymentStatus" defaultValue={b.paymentStatus} className="field">{Object.values(PaymentStatus).map((s) => <option key={s} value={s}>{s}</option>)}</select>
          </label>
          <label><span className="label">Driver name</span><input name="driverName" defaultValue={b.driverName ?? ""} className="field" /></label>
          <label><span className="label">Driver phone</span><input name="driverPhone" defaultValue={b.driverPhone ?? ""} className="field" dir="ltr" /></label>
          <label><span className="label">Internal notes</span><textarea name="adminNotes" rows={4} defaultValue={b.adminNotes ?? ""} className="field" /></label>
          <button className="btn-gold justify-center">Save</button>
        </form>
      </div>
    </>
  );
}
