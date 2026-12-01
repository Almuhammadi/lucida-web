import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getBookingSettings, getCurrencies, getLocations, getQuoteUsd, getVehicles } from "@/lib/catalog";
import { roundCharge } from "@/lib/money";
import { newReference, notifyBooking, siteUrl } from "@/lib/booking";
import { createPaymobCheckout, paymobEnabled } from "@/lib/paymob";

const schema = z.object({
  fromId: z.string().min(1),
  toId: z.string().min(1),
  vehicleId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  passengers: z.coerce.number().int().min(1).max(60),
  luggage: z.coerce.number().int().min(0).max(60),
  flightNumber: z.string().trim().max(20).optional(),
  pickupAddress: z.string().trim().max(300).optional(),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phoneCountry: z.string().regex(/^\+\d{1,4}$/),
  phone: z.string().regex(/^\d{4,15}$/),
  notes: z.string().trim().max(2000).optional(),
  paymentMethod: z.enum(["CARD", "CASH"]),
  currency: z.string().max(3).default("USD"),
  locale: z.enum(["en", "ar", "ru"]).default("en"),
  agree: z.literal(true),
});

/** Egypt has no DST; pickup times are entered in local Egypt time (UTC+2 / +3 in summer since 2023). */
function egyptToUtc(date: string, time: string) {
  const guess = new Date(`${date}T${time}:00Z`);
  const offsetHours = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", hour: "2-digit", hourCycle: "h23" }).format(guess),
  ) - guess.getUTCHours();
  const offset = ((offsetHours + 24) % 24);
  return new Date(guess.getTime() - offset * 3600_000);
}

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  const d = parsed.data;
  if (d.fromId === d.toId) return NextResponse.json({ error: "sameLocation" }, { status: 400 });

  const [settings, currencies, locations, vehicles, country] = await Promise.all([
    getBookingSettings(),
    getCurrencies(),
    getLocations("en"),
    getVehicles("en"),
    db.phoneCountry.findUnique({ where: { dialCode: d.phoneCountry } }),
  ]);
  if (country && (d.phone.length < country.minDigits || d.phone.length > country.maxDigits))
    return NextResponse.json({ error: "phoneLength" }, { status: 400 });

  const priceUsd = await getQuoteUsd(d.fromId, d.toId, d.vehicleId);
  const from = locations.find((l) => l.id === d.fromId);
  const to = locations.find((l) => l.id === d.toId);
  const vehicle = vehicles.find((v) => v.id === d.vehicleId);
  if (priceUsd == null || !from || !to || !vehicle) return NextResponse.json({ error: "routeNotFound" }, { status: 400 });
  if (d.passengers > vehicle.maxPassengers || d.luggage > vehicle.maxLuggage)
    return NextResponse.json({ error: "capacity" }, { status: 400 });

  const pickupAt = egyptToUtc(d.date, d.time);
  if (pickupAt.getTime() - Date.now() < settings.minHoursBeforePickup * 3600_000)
    return NextResponse.json({ error: "tooSoon", hours: settings.minHoursBeforePickup }, { status: 400 });

  const paymentMethod = d.paymentMethod === "CARD" && !paymobEnabled() ? "CASH" : d.paymentMethod;
  if (paymentMethod === "CASH" && !settings.allowCash && paymobEnabled())
    return NextResponse.json({ error: "generic" }, { status: 400 });

  const display = currencies.find((c) => c.code === d.currency) ?? currencies[0];
  const charge = currencies.find((c) => c.code === settings.chargeCurrency) ?? { code: "EGP", rate: 55 };
  const chargeAmount = roundCharge(priceUsd * charge.rate, charge.code);

  let reference = newReference();
  while (await db.booking.findUnique({ where: { reference } })) reference = newReference();

  const booking = await db.booking.create({
    data: {
      reference,
      status: paymentMethod === "CARD" ? "PENDING_PAYMENT" : "NEW",
      paymentMethod,
      locale: d.locale,
      customerName: d.name,
      customerEmail: d.email,
      phoneCountry: d.phoneCountry,
      phone: d.phone,
      fromLocationId: from.id,
      toLocationId: to.id,
      fromName: from.name,
      toName: to.name,
      vehicleClassId: vehicle.id,
      vehicleName: vehicle.name,
      pickupAt,
      passengers: d.passengers,
      luggage: d.luggage,
      flightNumber: d.flightNumber || null,
      pickupAddress: d.pickupAddress || null,
      notes: d.notes || null,
      priceUsd,
      displayCurrency: display?.code ?? "USD",
      displayAmount: Math.round(priceUsd * (display?.rate ?? 1) * 100) / 100,
      chargeCurrency: charge.code,
      chargeAmount,
    },
  });

  if (paymentMethod === "CARD") {
    try {
      const checkout = await createPaymobCheckout({
        amountEgp: chargeAmount,
        reference,
        name: d.name,
        email: d.email,
        phone: `${d.phoneCountry}${d.phone}`,
        description: `Transfer ${from.name} to ${to.name}`,
        siteUrl: siteUrl(),
        locale: d.locale,
      });
      await db.payment.create({
        data: { bookingId: booking.id, provider: "paymob", providerRef: String(checkout.intentionId), amount: chargeAmount, currency: charge.code },
      });
      return NextResponse.json({ reference, redirect: checkout.url });
    } catch (e) {
      console.error(e);
      // Booking is kept; the customer can retry payment from the confirmation page or pay cash.
      return NextResponse.json({ reference, paymentError: true });
    }
  }

  await notifyBooking(booking.id);
  return NextResponse.json({ reference });
}
