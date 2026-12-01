import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/booking";
import { createPaymobCheckout, paymobEnabled } from "@/lib/paymob";

/** Starts (or restarts) card payment for an unpaid booking. */
export async function POST(_req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const b = await db.booking.findUnique({ where: { reference } });
  if (!b || b.paymentStatus === "PAID" || b.status === "CANCELLED" || !paymobEnabled())
    return NextResponse.json({ error: "unavailable" }, { status: 400 });
  const checkout = await createPaymobCheckout({
    amountEgp: Number(b.chargeAmount),
    reference: b.reference,
    name: b.customerName,
    email: b.customerEmail,
    phone: `${b.phoneCountry}${b.phone}`,
    description: `Transfer ${b.fromName} to ${b.toName}`,
    siteUrl: siteUrl(),
    locale: b.locale,
  });
  await db.payment.create({
    data: { bookingId: b.id, provider: "paymob", providerRef: String(checkout.intentionId), amount: b.chargeAmount, currency: b.chargeCurrency },
  });
  return NextResponse.json({ redirect: checkout.url });
}
