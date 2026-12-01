import { LocationType } from "@prisma/client";
import { db } from "@/lib/db";
import { routing } from "@/i18n/routing";
import { PageTitle } from "@/components/admin/ui";
import { saveLocation } from "../catalog-actions";

type Loc = Awaited<ReturnType<typeof load>>[number];
const load = () => db.location.findMany({ include: { translations: true, _count: { select: { routesFrom: true, routesTo: true } } }, orderBy: [{ region: "asc" }, { sortOrder: "asc" }] });

function LocationForm({ loc }: { loc?: Loc }) {
  const tr = (l: string) => loc?.translations.find((t) => t.locale === l)?.name ?? "";
  return (
    <form action={saveLocation.bind(null, loc?.id ?? null)} className="grid gap-3 md:grid-cols-6 md:items-end">
      {routing.locales.map((l) => (
        <label key={l}><span className="label">Name {l.toUpperCase()}</span><input name={`name_${l}`} defaultValue={tr(l)} required={l === "en"} dir={l === "ar" ? "rtl" : "ltr"} className="field" /></label>
      ))}
      <label><span className="label">Type</span>
        <select name="type" defaultValue={loc?.type ?? "CITY"} className="field">{Object.values(LocationType).map((t) => <option key={t}>{t}</option>)}</select>
      </label>
      <label><span className="label">Region</span><input name="region" defaultValue={loc?.region ?? ""} className="field" placeholder="cairo, red_sea…" /></label>
      <label><span className="label">Order</span><input name="sortOrder" type="number" defaultValue={loc?.sortOrder ?? 0} className="field" /></label>
      <label className="md:col-span-3"><span className="label">Image URL</span><input name="imageUrl" defaultValue={loc?.imageUrl ?? ""} className="field" dir="ltr" /></label>
      <div className="flex items-center gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked={loc?.isActive ?? true} />Active</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isFeatured" defaultChecked={loc?.isFeatured ?? false} />Featured</label>
      </div>
      <button className="btn-gold justify-center">{loc ? "Save" : "Add location"}</button>
    </form>
  );
}

export default async function LocationsPage() {
  const locations = await load();
  return (
    <>
      <PageTitle title={`Locations (${locations.length})`} />
      <div className="card p-5"><h2 className="mb-4 font-display text-lg">New location</h2><LocationForm /></div>
      <div className="mt-6 grid gap-3">
        {locations.map((l) => (
          <details key={l.id} className="card group p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 text-sm">
              <span className="font-medium">{l.translations.find((t) => t.locale === "en")?.name}</span>
              <span className="text-muted">{l.type.toLowerCase()} · {l.region}</span>
              {l._count.routesFrom + l._count.routesTo === 0 && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">no prices</span>}
              {!l.isActive && <span className="rounded-full bg-ivory/10 px-2 py-0.5 text-xs">hidden</span>}
              {l.isFeatured && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs text-gold">featured</span>}
            </summary>
            <div className="mt-4"><LocationForm loc={l} /></div>
          </details>
        ))}
      </div>
    </>
  );
}
