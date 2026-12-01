import "server-only";
import { cache } from "react";
import { db } from "./db";

type Tr = { locale: string; name: string; description?: string | null; tagline?: string | null };

/** Pick the translation for `locale`, falling back to English, then to anything. */
export function pickTr<T extends Tr>(list: T[], locale: string): T | undefined {
  return list.find((t) => t.locale === locale) ?? list.find((t) => t.locale === "en") ?? list[0];
}

export type LocationDTO = {
  id: string;
  slug: string;
  name: string;
  type: string;
  region: string;
  imageUrl: string | null;
  isFeatured: boolean;
};

export type VehicleDTO = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  maxPassengers: number;
  maxLuggage: number;
  imageUrl: string | null;
};

/** price lookup: key "fromId:toId:vehicleId" -> USD */
export type PriceTable = Record<string, number>;

export const getLocations = cache(async (locale: string): Promise<LocationDTO[]> => {
  const rows = await db.location.findMany({
    where: { isActive: true },
    include: { translations: true },
    orderBy: { sortOrder: "asc" },
  });
  return rows.map((l) => ({
    id: l.id,
    slug: l.slug,
    name: pickTr(l.translations, locale)?.name ?? l.slug,
    type: l.type,
    region: l.region,
    imageUrl: l.imageUrl,
    isFeatured: l.isFeatured,
  }));
});

export const getVehicles = cache(async (locale: string): Promise<VehicleDTO[]> => {
  const rows = await db.vehicleClass.findMany({
    where: { isActive: true },
    include: { translations: true },
    orderBy: { sortOrder: "asc" },
  });
  return rows.map((v) => {
    const tr = pickTr(v.translations, locale);
    return {
      id: v.id,
      slug: v.slug,
      name: tr?.name ?? v.slug,
      tagline: tr?.tagline ?? "",
      category: v.category,
      maxPassengers: v.maxPassengers,
      maxLuggage: v.maxLuggage,
      imageUrl: v.imageUrl,
    };
  });
});

export const getPriceTable = cache(async (): Promise<PriceTable> => {
  const prices = await db.routePrice.findMany({
    where: { isActive: true, route: { isActive: true } },
    include: { route: true },
  });
  const table: PriceTable = {};
  for (const p of prices) {
    const usd = Number(p.priceUsd);
    const { fromLocationId: a, toLocationId: b, isBidirectional } = p.route;
    table[`${a}:${b}:${p.vehicleClassId}`] = usd;
    const reverse = `${b}:${a}:${p.vehicleClassId}`;
    if (isBidirectional && table[reverse] === undefined) table[reverse] = usd;
  }
  return table;
});

export async function getQuoteUsd(fromId: string, toId: string, vehicleId: string) {
  const table = await getPriceTable();
  return table[`${fromId}:${toId}:${vehicleId}`] ?? null;
}

export type PopularTrip = { from: LocationDTO; to: LocationDTO; vehicle: VehicleDTO; priceUsd: number };

export const getPopularTrips = cache(async (locale: string): Promise<PopularTrip[]> => {
  const [locations, vehicles, routes] = await Promise.all([
    getLocations(locale),
    getVehicles(locale),
    db.route.findMany({ where: { isPopular: true, isActive: true }, include: { prices: { where: { isActive: true } } } }),
  ]);
  const loc = new Map(locations.map((l) => [l.id, l]));
  const veh = new Map(vehicles.map((v) => [v.id, v]));
  const trips: PopularTrip[] = [];
  for (const r of routes) {
    const cheapest = [...r.prices].sort((a, b) => Number(a.priceUsd) - Number(b.priceUsd))[0];
    const from = loc.get(r.fromLocationId);
    const to = loc.get(r.toLocationId);
    const vehicle = cheapest && veh.get(cheapest.vehicleClassId);
    if (from && to && vehicle) trips.push({ from, to, vehicle, priceUsd: Number(cheapest.priceUsd) });
  }
  return trips;
});

export type CurrencyDTO = { code: string; symbol: string; rate: number };

export const getCurrencies = cache(async (): Promise<CurrencyDTO[]> => {
  const rows = await db.currency.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  return rows.map((c) => ({ code: c.code, symbol: c.symbol, rate: Number(c.rate) }));
});

export const getSetting = cache(async <T,>(key: string, fallback: T): Promise<T> => {
  const row = await db.setting.findUnique({ where: { key } });
  return (row?.value as T) ?? fallback;
});

export type ContactSettings = { phone: string; whatsapp: string; email: string; address: string };
export const defaultContact: ContactSettings = {
  phone: "+201038899188",
  whatsapp: "+201038899188",
  email: "info@lucidatravelegypt.com",
  address: "Shajarat Al-Durr Street, Al Madinah Al Munawarah District, Luxor, Egypt",
};
export const getContact = () => getSetting<ContactSettings>("contact", defaultContact);

export type BookingSettings = {
  minHoursBeforePickup: number;
  freeCancellationHours: number;
  chargeCurrency: string;
  allowCash: boolean;
};
export const getBookingSettings = () =>
  getSetting<BookingSettings>("booking", { minHoursBeforePickup: 12, freeCancellationHours: 24, chargeCurrency: "EGP", allowCash: true });

/** Location ids that appear in at least one priced route (in either direction). */
export async function getBookableLocationIds() {
  const table = await getPriceTable();
  const ids = new Set<string>();
  for (const key of Object.keys(table)) {
    const [a, b] = key.split(":");
    ids.add(a);
    ids.add(b);
  }
  return [...ids];
}

export const LEGACY_MEDIA = "https://lucidatravelegypt.com/wp-content/uploads";

export type PhoneCountryDTO = { dialCode: string; name: string; minDigits: number; maxDigits: number };
export const getPhoneCountries = cache(async (): Promise<PhoneCountryDTO[]> =>
  db.phoneCountry.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
);
