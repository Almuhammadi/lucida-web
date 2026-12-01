import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { adminEmail, esc, sendMail } from "./email";
import { formatMoney } from "./money";

export function newReference() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(5);
  const code = [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  return `LUC-${new Date().getFullYear()}-${code}`;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Emails the customer and the office once a booking is placed (cash) or paid (card). */
export async function notifyBooking(bookingId: string) {
  const b = await db.booking.findUnique({ where: { id: bookingId } });
  if (!b) return;
  const when = b.pickupAt.toISOString().replace("T", " ").slice(0, 16);
  const amount = formatMoney(Number(b.chargeAmount), b.chargeCurrency);
  const rows = [
    ["Reference", b.reference],
    ["Route", `${b.fromName} → ${b.toName}`],
    ["Vehicle", b.vehicleName],
    ["Pickup (Egypt time)", when],
    ["Passengers / luggage", `${b.passengers} / ${b.luggage}`],
    ["Flight", b.flightNumber ?? "-"],
    ["Pickup address", b.pickupAddress ?? "-"],
    ["Total", `${amount} (${b.paymentMethod === "CASH" ? "cash to driver" : b.paymentStatus === "PAID" ? "paid by card" : "card, unpaid"})`],
  ];
  const table = `<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="color:#888">${k}</td><td><b>${esc(String(v))}</b></td></tr>`)
    .join("")}</table>`;
  const link = `${siteUrl()}/${b.locale}/booking/${b.reference}`;
  await sendMail({
    to: b.customerEmail,
    subject: `Your Lucida booking ${b.reference}`,
    html: `<p>Dear ${esc(b.customerName)},</p><p>Thank you for booking with Lucida. Our team will contact you on WhatsApp to confirm your driver.</p>${table}<p><a href="${link}">View your booking</a></p>`,
  });
  await sendMail({
    to: adminEmail(),
    replyTo: b.customerEmail,
    subject: `New booking ${b.reference}: ${b.fromName} → ${b.toName}`,
    html: `<p>${esc(b.customerName)} · ${esc(b.phoneCountry)} ${esc(b.phone)} · ${esc(b.customerEmail)}</p>${table}<p>Notes: ${esc(b.notes ?? "-")}</p>`,
  });
}
