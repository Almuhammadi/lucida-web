import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPaymobHmac } from "@/lib/paymob";
import { notifyBooking } from "@/lib/booking";

/** Paymob "transaction processed" callback. Booking reference is the prefix of special_reference. */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = (await req.json().catch(() => null)) as { type?: string; obj?: Record<string, unknown> } | null;
  const obj = body?.obj;
  if (!obj || !verifyPaymobHmac(obj, url.searchParams.get("hmac") ?? "")) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  const order = obj.order as { merchant_order_id?: string; special_reference?: string } | undefined;
  const special = String(order?.merchant_order_id ?? order?.special_reference ?? obj.special_reference ?? "");
  const reference = special.match(/^LUC-\d{4}-[A-Z0-9]{5}/)?.[0];
  if (!reference) return NextResponse.json({ ok: true, ignored: true });

  const booking = await db.booking.findUnique({ where: { reference } });
  if (!booking) return NextResponse.json({ ok: true, ignored: true });

  const success = obj.success === true && obj.pending === false;
  await db.payment.create({
    data: {
      bookingId: booking.id,
      provider: "paymob",
      providerRef: String(obj.id ?? ""),
      amount: Number(obj.amount_cents ?? 0) / 100,
      currency: String(obj.currency ?? "EGP"),
      status: success ? "PAID" : "FAILED",
      raw: obj as object,
    },
  });
  if (success && booking.paymentStatus !== "PAID") {
    await db.booking.update({ where: { id: booking.id }, data: { paymentStatus: "PAID", status: "CONFIRMED" } });
    await notifyBooking(booking.id);
  }
  return NextResponse.json({ ok: true });
}
