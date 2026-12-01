"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireAdmin } from "@/lib/admin/auth";

function refresh() {
  revalidatePath("/admin/prices");
  revalidatePath("/", "layout");
}

/** Creates the route if needed and sets one vehicle's price. */
export async function setPrice(data: FormData) {
  const admin = await requireAdmin();
  const fromId = String(data.get("fromId"));
  const toId = String(data.get("toId"));
  const vehicleId = String(data.get("vehicleId"));
  const price = Number(data.get("price"));
  if (!fromId || !toId || fromId === toId || !vehicleId || !(price > 0)) return;
  // Reuse an existing route in the opposite direction instead of creating a duplicate pair.
  const route =
    (await db.route.findUnique({ where: { fromLocationId_toLocationId: { fromLocationId: fromId, toLocationId: toId } } })) ??
    (await db.route.create({ data: { fromLocationId: fromId, toLocationId: toId, isBidirectional: data.get("bidirectional") !== "off" } }));
  await db.routePrice.upsert({
    where: { routeId_vehicleClassId: { routeId: route.id, vehicleClassId: vehicleId } },
    update: { priceUsd: price, isActive: true },
    create: { routeId: route.id, vehicleClassId: vehicleId, priceUsd: price },
  });
  await audit(admin.sub, "set_price", "route", route.id, { vehicleId, price });
  refresh();
}

export async function updatePrice(priceId: string, data: FormData) {
  const admin = await requireAdmin();
  const price = Number(data.get("price"));
  if (!(price > 0)) return;
  await db.routePrice.update({ where: { id: priceId }, data: { priceUsd: price } });
  await audit(admin.sub, "update_price", "routePrice", priceId, { price });
  refresh();
}

export async function deletePrice(priceId: string) {
  const admin = await requireAdmin();
  const p = await db.routePrice.delete({ where: { id: priceId } });
  const left = await db.routePrice.count({ where: { routeId: p.routeId } });
  if (!left) await db.route.delete({ where: { id: p.routeId } });
  await audit(admin.sub, "delete_price", "routePrice", priceId);
  refresh();
}

export async function toggleRoute(routeId: string, field: "isBidirectional" | "isPopular" | "isActive") {
  const admin = await requireAdmin();
  const r = await db.route.findUniqueOrThrow({ where: { id: routeId } });
  await db.route.update({ where: { id: routeId }, data: { [field]: !r[field] } });
  await audit(admin.sub, `toggle_${field}`, "route", routeId);
  refresh();
}
