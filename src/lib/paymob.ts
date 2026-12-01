import "server-only";
import crypto from "node:crypto";

/** Paymob (Egypt) Intention API. Card payments are enabled only when all env vars are set. */
export function paymobEnabled() {
  return Boolean(process.env.PAYMOB_SECRET_KEY && process.env.PAYMOB_PUBLIC_KEY && process.env.PAYMOB_INTEGRATION_ID);
}

type IntentionInput = {
  amountEgp: number;
  reference: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  siteUrl: string;
  locale: string;
};

export async function createPaymobCheckout(i: IntentionInput) {
  const [first, ...rest] = i.name.trim().split(/\s+/);
  const res = await fetch("https://accept.paymob.com/v1/intention/", {
    method: "POST",
    headers: { Authorization: `Token ${process.env.PAYMOB_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: Math.round(i.amountEgp * 100),
      currency: "EGP",
      payment_methods: [Number(process.env.PAYMOB_INTEGRATION_ID)],
      items: [{ name: i.description.slice(0, 50), amount: Math.round(i.amountEgp * 100), description: i.description, quantity: 1 }],
      billing_data: {
        first_name: first || "Guest",
        last_name: rest.join(" ") || "Guest",
        email: i.email,
        phone_number: i.phone,
        country: "EG",
        city: "NA",
        street: "NA",
        building: "NA",
        floor: "NA",
        apartment: "NA",
      },
      special_reference: `${i.reference}-${Date.now()}`,
      notification_url: `${i.siteUrl}/api/paymob/webhook`,
      redirection_url: `${i.siteUrl}/${i.locale}/booking/${i.reference}`,
    }),
  });
  if (!res.ok) throw new Error(`Paymob intention failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { client_secret: string; id: string };
  return {
    intentionId: data.id,
    url: `https://accept.paymob.com/unifiedcheckout/?publicKey=${process.env.PAYMOB_PUBLIC_KEY}&clientSecret=${data.client_secret}`,
  };
}

/** Verifies the HMAC Paymob sends with "transaction processed" callbacks. */
export function verifyPaymobHmac(obj: Record<string, unknown>, hmac: string) {
  const secret = process.env.PAYMOB_HMAC_SECRET;
  if (!secret || !hmac) return false;
  const get = (path: string) =>
    path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
  const fields = [
    "amount_cents", "created_at", "currency", "error_occured", "has_parent_transaction", "id", "integration_id",
    "is_3d_secure", "is_auth", "is_capture", "is_refunded", "is_standalone_payment", "is_voided", "order.id", "owner",
    "pending", "source_data.pan", "source_data.sub_type", "source_data.type", "success",
  ];
  const concatenated = fields.map((f) => String(get(f) ?? "")).join("");
  const digest = crypto.createHmac("sha512", secret).update(concatenated).digest("hex");
  return digest.length === hmac.length && crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(hmac));
}
