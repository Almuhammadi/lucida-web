"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { audit, requireAdmin } from "@/lib/admin/auth";

const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();

async function saveSetting(key: string, value: object) {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

export async function saveContact(d: FormData) {
  const admin = await requireAdmin();
  const value = { phone: str(d, "phone"), whatsapp: str(d, "whatsapp"), email: str(d, "email"), address: str(d, "address") };
  await saveSetting("contact", value);
  const social = { facebook: str(d, "facebook"), instagram: str(d, "instagram"), tiktok: str(d, "tiktok"), youtube: str(d, "youtube") };
  await saveSetting("social", social);
  await audit(admin.sub, "update", "setting", "contact");
  revalidatePath("/", "layout");
}

export async function saveBookingSettings(d: FormData) {
  const admin = await requireAdmin();
  await saveSetting("booking", {
    minHoursBeforePickup: Number(d.get("minHoursBeforePickup")) || 0,
    freeCancellationHours: Number(d.get("freeCancellationHours")) || 0,
    chargeCurrency: str(d, "chargeCurrency") || "EGP",
    allowCash: d.get("allowCash") === "on",
  });
  await audit(admin.sub, "update", "setting", "booking");
  revalidatePath("/", "layout");
}

export async function saveCurrencies(d: FormData) {
  const admin = await requireAdmin();
  const currencies = await db.currency.findMany();
  for (const c of currencies) {
    const rate = Number(d.get(`rate_${c.code}`));
    await db.currency.update({
      where: { code: c.code },
      data: { rate: c.code === "USD" ? 1 : rate > 0 ? rate : c.rate, isActive: c.code === "USD" || d.get(`active_${c.code}`) === "on" },
    });
  }
  await audit(admin.sub, "update", "currency", undefined);
  revalidatePath("/", "layout");
}

export async function changePassword(_: unknown, d: FormData) {
  const admin = await requireAdmin();
  const current = String(d.get("current") ?? "");
  const next = String(d.get("next") ?? "");
  const user = await db.adminUser.findUniqueOrThrow({ where: { id: admin.sub } });
  if (!(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is wrong." };
  if (next.length < 10) return { error: "Use at least 10 characters." };
  await db.adminUser.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  await audit(admin.sub, "change_password", "adminUser", user.id);
  return { ok: "Password changed." };
}
