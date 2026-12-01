"use server";

import { revalidatePath } from "next/cache";
import { LocationType } from "@prisma/client";
import { db } from "@/lib/db";
import { audit, requireAdmin } from "@/lib/admin/auth";
import { routing } from "@/i18n/routing";

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();

export async function saveLocation(id: string | null, d: FormData) {
  const admin = await requireAdmin();
  const nameEn = str(d, "name_en");
  if (!nameEn) return;
  const type = str(d, "type") as LocationType;
  const base = {
    type: Object.values(LocationType).includes(type) ? type : LocationType.CITY,
    region: str(d, "region") || "other",
    imageUrl: str(d, "imageUrl") || null,
    isFeatured: d.get("isFeatured") === "on",
    isActive: d.get("isActive") === "on",
    sortOrder: Number(d.get("sortOrder") ?? 0) || 0,
  };
  const loc = id
    ? await db.location.update({ where: { id }, data: base })
    : await db.location.create({ data: { ...base, slug: `${slugify(nameEn)}-${Date.now().toString(36)}` } });
  for (const locale of routing.locales) {
    const name = str(d, `name_${locale}`);
    if (!name) continue;
    await db.locationTranslation.upsert({
      where: { locationId_locale: { locationId: loc.id, locale } },
      update: { name },
      create: { locationId: loc.id, locale, name },
    });
  }
  await audit(admin.sub, id ? "update" : "create", "location", loc.id);
  revalidatePath("/admin/locations");
  revalidatePath("/", "layout");
}

export async function saveVehicle(id: string | null, d: FormData) {
  const admin = await requireAdmin();
  const nameEn = str(d, "name_en");
  if (!nameEn) return;
  const base = {
    category: str(d, "category") || "Standard",
    maxPassengers: Number(d.get("maxPassengers")) || 1,
    maxLuggage: Number(d.get("maxLuggage")) || 0,
    imageUrl: str(d, "imageUrl") || null,
    isActive: d.get("isActive") === "on",
    sortOrder: Number(d.get("sortOrder") ?? 0) || 0,
  };
  const v = id
    ? await db.vehicleClass.update({ where: { id }, data: base })
    : await db.vehicleClass.create({ data: { ...base, slug: `${slugify(nameEn)}-${Date.now().toString(36)}` } });
  for (const locale of routing.locales) {
    const name = str(d, `name_${locale}`);
    if (!name) continue;
    const tagline = str(d, `tagline_${locale}`) || null;
    await db.vehicleClassTranslation.upsert({
      where: { vehicleClassId_locale: { vehicleClassId: v.id, locale } },
      update: { name, tagline },
      create: { vehicleClassId: v.id, locale, name, tagline },
    });
  }
  await audit(admin.sub, id ? "update" : "create", "vehicle", v.id);
  revalidatePath("/admin/vehicles");
  revalidatePath("/", "layout");
}
