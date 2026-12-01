import { Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getLocations, getVehicles } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { PageTitle } from "@/components/admin/ui";
import { deletePrice, setPrice, toggleRoute, updatePrice } from "./actions";

export default async function PricesPage() {
  const [locations, vehicles, routes] = await Promise.all([
    getLocations("en"),
    getVehicles("en"),
    db.route.findMany({ include: { prices: true } }),
  ]);
  const name = new Map(locations.map((l) => [l.id, l.name]));
  const vname = new Map(vehicles.map((v) => [v.id, v.name]));
  routes.sort((a, b) => `${name.get(a.fromLocationId)}${name.get(a.toLocationId)}`.localeCompare(`${name.get(b.fromLocationId)}${name.get(b.toLocationId)}`));

  return (
    <>
      <PageTitle title="Prices (USD)" />
      <form action={setPrice} className="card grid gap-3 p-5 md:grid-cols-[1fr_1fr_1fr_120px_auto] md:items-end">
        <label><span className="label">From</span>
          <select name="fromId" required className="field"><option value="">Select</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </label>
        <label><span className="label">To</span>
          <select name="toId" required className="field"><option value="">Select</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </label>
        <label><span className="label">Vehicle</span>
          <select name="vehicleId" required className="field">{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
        </label>
        <label><span className="label">Price $</span><input name="price" type="number" step="0.01" min="1" required className="field" /></label>
        <button className="btn-gold h-[46px]">Add / update</button>
        <p className="text-xs text-muted md:col-span-5">New routes work both ways with the same price. Turn off &quot;both ways&quot; on a route to price each direction separately.</p>
      </form>

      <div className="mt-8 grid gap-4">
        {routes.map((r) => (
          <div key={r.id} className={cn("card p-5", !r.isActive && "opacity-50")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg">{name.get(r.fromLocationId)} {r.isBidirectional ? "⇄" : "→"} {name.get(r.toLocationId)}</h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {(["isBidirectional", "isPopular", "isActive"] as const).map((f) => (
                  <form key={f} action={toggleRoute.bind(null, r.id, f)}>
                    <button className={cn("rounded-full border px-3 py-1", r[f] ? "border-gold text-gold" : "border-line text-muted")}>
                      {{ isBidirectional: "Both ways", isPopular: "Popular on home", isActive: "Active" }[f]}
                    </button>
                  </form>
                ))}
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {r.prices.map((p) => (
                <div key={p.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
                  <span className="flex-1 text-sm">{vname.get(p.vehicleClassId)}</span>
                  <form action={updatePrice.bind(null, p.id)} className="flex items-center gap-1">
                    <input name="price" type="number" step="0.01" min="1" defaultValue={Number(p.priceUsd)} className="w-24 rounded-lg border border-line bg-ink px-2 py-1 text-sm" />
                    <button className="rounded-lg bg-gold/15 px-2 py-1 text-xs text-gold">Save</button>
                  </form>
                  <form action={deletePrice.bind(null, p.id)}>
                    <button aria-label="Remove price" className="p-1 text-muted hover:text-red-400"><Trash2 size={14} /></button>
                  </form>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
