import { db } from "@/lib/db";
import { routing } from "@/i18n/routing";
import { PageTitle } from "@/components/admin/ui";
import { saveVehicle } from "../catalog-actions";

type Veh = Awaited<ReturnType<typeof load>>[number];
const load = () => db.vehicleClass.findMany({ include: { translations: true }, orderBy: { sortOrder: "asc" } });

function VehicleForm({ v }: { v?: Veh }) {
  const tr = (l: string) => v?.translations.find((t) => t.locale === l);
  return (
    <form action={saveVehicle.bind(null, v?.id ?? null)} className="grid gap-3 md:grid-cols-6 md:items-end">
      {routing.locales.map((l) => (
        <div key={l} className="grid gap-3 md:col-span-2">
          <label><span className="label">Name {l.toUpperCase()}</span><input name={`name_${l}`} defaultValue={tr(l)?.name ?? ""} required={l === "en"} dir={l === "ar" ? "rtl" : "ltr"} className="field" /></label>
          <label><span className="label">Tagline {l.toUpperCase()}</span><input name={`tagline_${l}`} defaultValue={tr(l)?.tagline ?? ""} dir={l === "ar" ? "rtl" : "ltr"} className="field" /></label>
        </div>
      ))}
      <label><span className="label">Category</span><input name="category" defaultValue={v?.category ?? ""} className="field" /></label>
      <label><span className="label">Max passengers</span><input name="maxPassengers" type="number" min={1} defaultValue={v?.maxPassengers ?? 3} className="field" /></label>
      <label><span className="label">Max luggage</span><input name="maxLuggage" type="number" min={0} defaultValue={v?.maxLuggage ?? 2} className="field" /></label>
      <label><span className="label">Order</span><input name="sortOrder" type="number" defaultValue={v?.sortOrder ?? 0} className="field" /></label>
      <label className="md:col-span-2"><span className="label">Image URL</span><input name="imageUrl" defaultValue={v?.imageUrl ?? ""} className="field" dir="ltr" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={v?.isActive ?? true} />Active</label>
      <button className="btn-gold justify-center">{v ? "Save" : "Add vehicle"}</button>
    </form>
  );
}

export default async function VehiclesPage() {
  const vehicles = await load();
  return (
    <>
      <PageTitle title={`Vehicles (${vehicles.length})`} />
      <div className="card p-5"><h2 className="mb-4 font-display text-lg">New vehicle</h2><VehicleForm /></div>
      <div className="mt-6 grid gap-3">
        {vehicles.map((v) => (
          <details key={v.id} className="card p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3 text-sm">
              <span className="font-medium">{v.translations.find((t) => t.locale === "en")?.name}</span>
              <span className="text-muted">{v.category} · {v.maxPassengers} pax · {v.maxLuggage} bags</span>
              {!v.isActive && <span className="rounded-full bg-ivory/10 px-2 py-0.5 text-xs">hidden</span>}
            </summary>
            <div className="mt-4"><VehicleForm v={v} /></div>
          </details>
        ))}
      </div>
    </>
  );
}
