import { db } from "@/lib/db";
import { getBookingSettings, getContact, getSetting } from "@/lib/catalog";
import { paymobEnabled } from "@/lib/paymob";
import { PageTitle } from "@/components/admin/ui";
import { saveBookingSettings, saveContact, saveCurrencies } from "./actions";
import { PasswordForm } from "./password-form";

export default async function SettingsPage() {
  const [contact, booking, social, currencies] = await Promise.all([
    getContact(),
    getBookingSettings(),
    getSetting<Record<string, string>>("social", {}),
    db.currency.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="Settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <form action={saveContact} className="card grid gap-3 p-6">
          <h2 className="font-display text-lg">Contact &amp; social</h2>
          {(["phone", "whatsapp", "email", "address"] as const).map((k) => (
            <label key={k}><span className="label capitalize">{k}</span><input name={k} defaultValue={contact[k]} className="field" /></label>
          ))}
          {(["facebook", "instagram", "tiktok", "youtube"] as const).map((k) => (
            <label key={k}><span className="label capitalize">{k} URL</span><input name={k} defaultValue={social[k] ?? ""} className="field" dir="ltr" /></label>
          ))}
          <button className="btn-gold justify-self-start">Save</button>
        </form>

        <div className="grid gap-6">
          <form action={saveBookingSettings} className="card grid gap-3 p-6">
            <h2 className="font-display text-lg">Booking rules</h2>
            <label><span className="label">Minimum hours before pickup</span><input name="minHoursBeforePickup" type="number" min={0} defaultValue={booking.minHoursBeforePickup} className="field" /></label>
            <label><span className="label">Free cancellation (hours before pickup)</span><input name="freeCancellationHours" type="number" min={0} defaultValue={booking.freeCancellationHours} className="field" /></label>
            <label><span className="label">Charge currency</span><input name="chargeCurrency" defaultValue={booking.chargeCurrency} className="field" /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="allowCash" defaultChecked={booking.allowCash} />Allow paying the driver in cash</label>
            <p className="text-xs text-muted">Online card payments (Paymob): {paymobEnabled() ? "connected" : "not connected yet, so all bookings are cash for now"}.</p>
            <button className="btn-gold justify-self-start">Save</button>
          </form>

          <form action={saveCurrencies} className="card grid gap-3 p-6">
            <h2 className="font-display text-lg">Currencies (units per 1 USD)</h2>
            {currencies.map((c) => (
              <div key={c.code} className="grid grid-cols-[70px_1fr_auto] items-center gap-3">
                <span className="font-medium">{c.code} {c.symbol}</span>
                <input name={`rate_${c.code}`} type="number" step="0.0001" min="0" defaultValue={Number(c.rate)} disabled={c.code === "USD"} className="field" />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`active_${c.code}`} defaultChecked={c.isActive} disabled={c.code === "USD"} />Shown</label>
              </div>
            ))}
            <button className="btn-gold justify-self-start">Save rates</button>
          </form>

          <PasswordForm />
        </div>
      </div>
    </>
  );
}
