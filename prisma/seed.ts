/**
 * Imports all data extracted from the original WordPress site (lucidatravelegypt.com)
 * from ./data into the database. Safe to re-run: everything is upserted.
 */
import { PrismaClient, LocationType } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const dataDir = path.join(__dirname, "..", "data");
const read = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));

type LegacyLocation = {
  legacy_id: number;
  name_en: string;
  description_en: string;
  image_url: string | null;
  region: string;
  type: string;
  sort_order: number;
  featured_on_home: boolean;
};
type LegacyVehicle = {
  legacy_id: number;
  name_en: string;
  tagline_en: string;
  passengers: number;
  luggage: number;
  category: string;
  image_url: string;
};
type LegacyRoute = { pickup_id: number; dropoff_id: number; vehicle_id: number; price_usd: number };
type Merge = { merge: Record<string, number>; rename: Record<string, string>; dropVehicles: number[] };
type Names = {
  locations: Record<string, { ar: string; ru: string }>;
  vehicles: Record<string, { ar: { name: string; tagline: string }; ru: { name: string; tagline: string } }>;
};

const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function main() {
  // `--if-empty` (used on every production start) imports the catalog only into an empty database,
  // so prices and names edited in the admin are never overwritten. The first admin is still ensured.
  const ifEmpty = process.argv.includes("--if-empty");
  if (ifEmpty && (await prisma.location.count()) > 0) {
    await ensureAdmin();
    console.log("Database already has data: catalog import skipped.");
    return;
  }
  const locations = read<LegacyLocation[]>("locations.json");
  const vehicles = read<LegacyVehicle[]>("vehicles.json");
  const routes = read<LegacyRoute[]>("routes.json");
  const merge = read<Merge>("location-merge.json");
  const names = read<Names>("names-i18n.json");
  const countries = read<{ dial_code: string; name_en: string; min_digits: number; max_digits: number; sort_order: number }[]>(
    "phone-countries.json",
  );

  const canonical = (legacyId: number) => merge.merge[String(legacyId)] ?? legacyId;
  const featuredIds = new Set(locations.filter((l) => l.featured_on_home).map((l) => canonical(l.legacy_id)));

  // Locations
  const locIdByLegacy = new Map<number, string>();
  for (const l of locations) {
    if (merge.merge[String(l.legacy_id)]) continue;
    const nameEn = merge.rename[String(l.legacy_id)] ?? l.name_en;
    const slug = slugify(nameEn);
    const type = l.type.toUpperCase() as LocationType;
    const loc = await prisma.location.upsert({
      where: { legacyId: l.legacy_id },
      update: { slug, type, region: l.region, sortOrder: l.sort_order, isFeatured: featuredIds.has(l.legacy_id) },
      create: {
        legacyId: l.legacy_id,
        slug,
        type,
        region: l.region,
        imageUrl: l.image_url,
        sortOrder: l.sort_order,
        isFeatured: featuredIds.has(l.legacy_id),
      },
    });
    locIdByLegacy.set(l.legacy_id, loc.id);
    const tr = names.locations[String(l.legacy_id)];
    const entries: [string, string][] = [["en", nameEn]];
    if (tr) entries.push(["ar", tr.ar], ["ru", tr.ru]);
    for (const [locale, name] of entries) {
      await prisma.locationTranslation.upsert({
        where: { locationId_locale: { locationId: loc.id, locale } },
        update: { name },
        create: { locationId: loc.id, locale, name },
      });
    }
  }
  // Merged duplicates point at their canonical location
  for (const [from, to] of Object.entries(merge.merge)) locIdByLegacy.set(Number(from), locIdByLegacy.get(to)!);

  // Vehicles
  const vehIdByLegacy = new Map<number, string>();
  let vOrder = 0;
  const order = [1, 2, 3, 9, 4, 5, 136, 137, 8];
  for (const legacyId of order) {
    const v = vehicles.find((x) => x.legacy_id === legacyId);
    if (!v || merge.dropVehicles.includes(v.legacy_id)) continue;
    const slug = slugify(v.name_en);
    const vc = await prisma.vehicleClass.upsert({
      where: { legacyId: v.legacy_id },
      update: { slug, maxPassengers: v.passengers, maxLuggage: v.luggage, category: v.category, sortOrder: vOrder },
      create: {
        legacyId: v.legacy_id,
        slug,
        category: v.category,
        maxPassengers: v.passengers,
        maxLuggage: v.luggage,
        imageUrl: v.image_url,
        sortOrder: vOrder,
      },
    });
    vOrder++;
    vehIdByLegacy.set(v.legacy_id, vc.id);
    const tr = names.vehicles[String(v.legacy_id)];
    const entries: [string, string, string][] = [["en", v.name_en, v.tagline_en]];
    if (tr) entries.push(["ar", tr.ar.name, tr.ar.tagline], ["ru", tr.ru.name, tr.ru.tagline]);
    for (const [locale, name, tagline] of entries) {
      await prisma.vehicleClassTranslation.upsert({
        where: { vehicleClassId_locale: { vehicleClassId: vc.id, locale } },
        update: { name, tagline },
        create: { vehicleClassId: vc.id, locale, name, tagline },
      });
    }
  }

  // Routes + prices. When two legacy routes collapse into one after merging duplicates,
  // the first price seen wins (the "Airport" routes come before the single "Cairo Airport" one).
  const popular = new Set(["35-39", "35-36", "1-2", "35-40", "1-86", "35-37"]);
  const seen = new Set<string>();
  const sorted = [...routes].sort((a, b) => (a.pickup_id === 1 ? 1 : 0) - (b.pickup_id === 1 ? 1 : 0));
  for (const r of sorted) {
    const fromId = locIdByLegacy.get(r.pickup_id);
    const toId = locIdByLegacy.get(r.dropoff_id);
    const vehId = vehIdByLegacy.get(r.vehicle_id);
    if (!fromId || !toId || !vehId) continue;
    const key = `${fromId}:${toId}:${vehId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const popKey = `${canonical(r.pickup_id)}-${canonical(r.dropoff_id)}`;
    const route = await prisma.route.upsert({
      where: { fromLocationId_toLocationId: { fromLocationId: fromId, toLocationId: toId } },
      // The original site only priced one direction; same price both ways by default (editable in admin).
      update: {},
      create: { fromLocationId: fromId, toLocationId: toId, isBidirectional: true, isPopular: popular.has(popKey) },
    });
    await prisma.routePrice.upsert({
      where: { routeId_vehicleClassId: { routeId: route.id, vehicleClassId: vehId } },
      update: { priceUsd: r.price_usd },
      create: { routeId: route.id, vehicleClassId: vehId, priceUsd: r.price_usd },
    });
  }

  // Phone countries
  for (const c of countries) {
    await prisma.phoneCountry.upsert({
      where: { dialCode: c.dial_code },
      update: { name: c.name_en, minDigits: c.min_digits, maxDigits: c.max_digits, sortOrder: c.sort_order },
      create: { dialCode: c.dial_code, name: c.name_en, minDigits: c.min_digits, maxDigits: c.max_digits, sortOrder: c.sort_order },
    });
  }

  // Currencies (rates per 1 USD; EGP 55 matches the original site's conversion)
  const currencies = [
    { code: "USD", symbol: "$", rate: 1 },
    { code: "EUR", symbol: "€", rate: 0.92 },
    { code: "GBP", symbol: "£", rate: 0.79 },
    { code: "RUB", symbol: "₽", rate: 95 },
    { code: "EGP", symbol: "E£", rate: 55 },
  ];
  for (const [i, c] of currencies.entries()) {
    await prisma.currency.upsert({
      where: { code: c.code },
      update: {},
      create: { ...c, sortOrder: i },
    });
  }

  // Settings
  const settings: Record<string, unknown> = {
    contact: {
      phone: "+201038899188",
      whatsapp: "+201038899188",
      email: "info@lucidatravelegypt.com",
      address: "Shajarat Al-Durr Street, Al Madinah Al Munawarah District, Luxor, Egypt",
    },
    booking: { minHoursBeforePickup: 12, freeCancellationHours: 24, chargeCurrency: "EGP", allowCash: true },
    social: { facebook: "", instagram: "", tiktok: "", youtube: "" },
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value: value as object } });
  }

  await ensureAdmin();

  const counts = {
    locations: await prisma.location.count(),
    vehicles: await prisma.vehicleClass.count(),
    routes: await prisma.route.count(),
    prices: await prisma.routePrice.count(),
    countries: await prisma.phoneCountry.count(),
  };
  console.log("Seeded", counts);
}

async function ensureAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@lucidatravelegypt.com";
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (password) {
    await prisma.adminUser.upsert({
      where: { email },
      update: {},
      create: { email, name: "Admin", role: "OWNER", passwordHash: await bcrypt.hash(password, 10) },
    });
  } else {
    console.warn("SEED_ADMIN_PASSWORD not set: no admin user created.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
