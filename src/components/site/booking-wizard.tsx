"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, CreditCard, Luggage, Banknote, Plane, Users } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { cn, safeImage } from "@/lib/utils";
import { formatMoney, roundCharge } from "@/lib/money";
import type { LocationDTO, PhoneCountryDTO, PriceTable, VehicleDTO } from "@/lib/catalog";
import { Price, useCurrency } from "./currency";
import { Cover } from "./section";

type Props = {
  locations: LocationDTO[];
  vehicles: VehicleDTO[];
  prices: PriceTable;
  countries: PhoneCountryDTO[];
  minHours: number;
  cardEnabled: boolean;
  cashEnabled: boolean;
  initial: { from?: string; to?: string; vehicle?: string; date?: string };
};

const pad = (n: number) => String(n).padStart(2, "0");

export function BookingWizard({ locations, vehicles, prices, countries, minHours, cardEnabled, cashEnabled, initial }: Props) {
  const t = useTranslations("booking");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const { currencies, currency } = useCurrency();

  const [step, setStep] = useState(0);
  const [from, setFrom] = useState(initial.from ?? "");
  const [to, setTo] = useState(initial.to ?? "");
  const [vehicleId, setVehicleId] = useState(initial.vehicle ?? "");
  const earliest = useMemo(() => new Date(Date.now() + minHours * 3600_000), [minHours]);
  const [date, setDate] = useState(initial.date ?? "");
  const [time, setTime] = useState("10:00");
  const [form, setForm] = useState({
    passengers: 1, luggage: 1, flightNumber: "", pickupAddress: "", name: "", email: "",
    phoneCountry: countries.find((c) => c.dialCode === "+44")?.dialCode ?? countries[0]?.dialCode ?? "+20",
    phone: "", notes: "",
  });
  const [payment, setPayment] = useState<"CARD" | "CASH">(cardEnabled ? "CARD" : "CASH");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Locations that have at least one price with another location
  const connected = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const key of Object.keys(prices)) {
      const [a, b] = key.split(":");
      if (!map.has(a)) map.set(a, new Set());
      map.get(a)!.add(b);
    }
    return map;
  }, [prices]);
  const pickups = locations.filter((l) => connected.has(l.id));
  const dropoffs = from ? locations.filter((l) => connected.get(from)?.has(l.id)) : pickups;
  const routeVehicles = vehicles
    .map((v) => ({ v, usd: prices[`${from}:${to}:${v.id}`] }))
    .filter((x) => x.usd !== undefined)
    .sort((a, b) => a.usd - b.usd);
  const selected = routeVehicles.find((x) => x.v.id === vehicleId);
  const fromName = locations.find((l) => l.id === from)?.name;
  const toName = locations.find((l) => l.id === to)?.name;
  const country = countries.find((c) => c.dialCode === form.phoneCountry);
  const egp = currencies.find((c) => c.code === "EGP");
  const chargeEgp = selected && egp ? roundCharge(selected.usd * egp.rate, "EGP") : null;

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  function validateStep(s: number): string | null {
    if (s === 0) {
      if (!from || !to || !date || !time) return t("errors.required");
      if (from === to) return t("errors.sameLocation");
      if (new Date(`${date}T${time}:00`) < earliest) return t("errors.tooSoon", { hours: minHours });
      if (!routeVehicles.length) return t("errors.routeNotFound");
    }
    if (s === 1) {
      if (!selected) return t("errors.required");
      if (form.passengers > selected.v.maxPassengers) return t("errors.capacity", { max: selected.v.maxPassengers });
      if (form.luggage > selected.v.maxLuggage) return t("errors.capacity", { max: selected.v.maxLuggage });
    }
    if (s === 2) {
      if (form.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(form.email)) return t("errors.required");
      const digits = form.phone.replace(/\D/g, "");
      if (country && (digits.length < country.minDigits || digits.length > country.maxDigits))
        return t("errors.phoneLength", { min: country.minDigits, max: country.maxDigits });
    }
    return null;
  }

  function next() {
    const e = validateStep(step);
    setError(e);
    if (!e) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submit() {
    if (!agree) return setError(t("errors.required"));
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromId: from, toId: to, vehicleId, date, time, ...form, phone: form.phone.replace(/\D/g, ""),
          paymentMethod: payment, currency: currency.code, locale, agree,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const key = data.error && t.has(`errors.${data.error}`) ? data.error : "generic";
        setError(t(`errors.${key}`, { hours: data.hours ?? minHours, min: country?.minDigits ?? 0, max: country?.maxDigits ?? 0 }));
        setSubmitting(false);
        return;
      }
      if (data.redirect) window.location.href = data.redirect;
      else router.push(`/booking/${data.reference}`);
    } catch {
      setError(t("errors.generic"));
      setSubmitting(false);
    }
  }

  const steps = [t("stepTrip"), t("stepVehicle"), t("stepDetails"), t("stepPayment")];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        {/* Stepper */}
        <ol className="mb-8 flex items-center gap-2">
          {steps.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                disabled={i > step}
                onClick={() => i < step && setStep(i)}
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm font-medium transition",
                  i < step && "border-gold bg-gold text-ink",
                  i === step && "border-gold text-gold",
                  i > step && "border-line text-muted",
                )}
              >
                {i < step ? <Check size={16} /> : i + 1}
              </button>
              <span className={cn("hidden text-sm sm:block", i === step ? "text-ivory" : "text-muted")}>{s}</span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-line" />}
            </li>
          ))}
        </ol>

        <div className="card p-6 md:p-8">
          {step === 0 && (
            <div className="grid gap-5">
              <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
                <label>
                  <span className="label">{t("pickup")}</span>
                  <select className="field" value={from} onChange={(e) => { setFrom(e.target.value); setVehicleId(""); }}>
                    <option value="">{t("selectPickup")}</option>
                    {pickups.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </label>
                <button type="button" aria-label={t("swap")} onClick={() => { setFrom(to); setTo(from); }} className="mx-auto grid h-11 w-11 place-items-center rounded-full border border-line text-gold hover:border-gold">
                  <ArrowLeftRight size={16} />
                </button>
                <label>
                  <span className="label">{t("dropoff")}</span>
                  <select className="field" value={to} onChange={(e) => { setTo(e.target.value); setVehicleId(""); }}>
                    <option value="">{t("selectDropoff")}</option>
                    {dropoffs.filter((l) => l.id !== from).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className="label">{t("date")}</span>
                  <input type="date" className="field" value={date} min={`${earliest.getFullYear()}-${pad(earliest.getMonth() + 1)}-${pad(earliest.getDate())}`} onChange={(e) => setDate(e.target.value)} />
                </label>
                <label>
                  <span className="label">{t("time")}</span>
                  <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
                </label>
              </div>
              {from && to && !routeVehicles.length && <p className="text-sm text-gold">{t("noVehicles")}</p>}
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl text-ivory">{t("chooseVehicle")}</h2>
              <div className="mt-6 grid gap-4">
                {routeVehicles.map(({ v, usd }) => (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => setVehicleId(v.id)}
                    className={cn(
                      "group grid items-center gap-4 rounded-2xl border p-4 text-start transition sm:grid-cols-[150px_1fr_auto]",
                      vehicleId === v.id ? "border-gold bg-gold/5" : "border-line hover:border-gold/50",
                    )}
                  >
                    <Cover src={safeImage(v.imageUrl)} alt={v.name} className="aspect-[16/10] rounded-xl bg-ivory/5" />
                    <div>
                      <p className="font-display text-lg text-ivory">{v.name}</p>
                      <p className="text-sm text-muted">{v.tagline}</p>
                      <div className="mt-2 flex gap-4 text-sm text-ivory/80">
                        <span className="flex items-center gap-1"><Users size={14} className="text-gold" />{v.maxPassengers}</span>
                        <span className="flex items-center gap-1"><Luggage size={14} className="text-gold" />{v.maxLuggage}</span>
                      </div>
                    </div>
                    <Price usd={usd} className="font-display text-2xl text-gold" />
                  </button>
                ))}
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <label>
                  <span className="label">{t("passengersLabel")}</span>
                  <input type="number" min={1} max={selected?.v.maxPassengers ?? 60} className="field" value={form.passengers} onChange={(e) => set("passengers", Number(e.target.value))} />
                </label>
                <label>
                  <span className="label">{t("luggageLabel")}</span>
                  <input type="number" min={0} max={selected?.v.maxLuggage ?? 60} className="field" value={form.luggage} onChange={(e) => set("luggage", Number(e.target.value))} />
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="label">{t("name")}</span>
                  <input className="field" value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
                </label>
                <label>
                  <span className="label">{t("email")}</span>
                  <input type="email" dir="ltr" className="field" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />
                </label>
              </div>
              <div>
                <span className="label">{t("phone")}</span>
                <div className="grid grid-cols-[140px_1fr] gap-2" dir="ltr">
                  <select className="field" value={form.phoneCountry} onChange={(e) => set("phoneCountry", e.target.value)}>
                    {countries.map((c) => <option key={c.dialCode} value={c.dialCode}>{c.dialCode} {c.name}</option>)}
                  </select>
                  <input inputMode="numeric" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value.replace(/[^\d]/g, ""))} autoComplete="tel-national" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  <span className="label flex items-center gap-1.5"><Plane size={13} className="text-gold" />{t("flight")} <span className="text-muted">({t("optional")})</span></span>
                  <input className="field uppercase" dir="ltr" placeholder={t("flightHint")} value={form.flightNumber} onChange={(e) => set("flightNumber", e.target.value)} />
                </label>
                <label>
                  <span className="label">{t("hotel")} <span className="text-muted">({t("optional")})</span></span>
                  <input className="field" value={form.pickupAddress} onChange={(e) => set("pickupAddress", e.target.value)} />
                </label>
              </div>
              <label>
                <span className="label">{t("notes")} <span className="text-muted">({t("optional")})</span></span>
                <textarea rows={3} className="field" placeholder={t("notesHint")} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-4">
              {cardEnabled && (
                <PayOption active={payment === "CARD"} onClick={() => setPayment("CARD")} Icon={CreditCard} label={t("payCard")} />
              )}
              {cashEnabled && (
                <PayOption active={payment === "CASH"} onClick={() => setPayment("CASH")} Icon={Banknote} label={t("payCash")} />
              )}
              {payment === "CARD" && chargeEgp && (
                <p className="text-sm text-muted">{t("chargedIn", { amount: formatMoney(chargeEgp, "EGP", locale) })}</p>
              )}
              <label className="mt-2 flex items-start gap-3 text-sm text-ivory/85">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-4 w-4 accent-[#c9a227]" />
                <span>{t("agree")}</span>
              </label>
            </div>
          )}

          {error && <p className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}

          <div className="mt-8 flex justify-between gap-3">
            {step > 0 ? (
              <button type="button" className="btn-ghost" onClick={() => { setError(null); setStep((s) => s - 1); }}>
                <ArrowLeft size={16} className="rtl:rotate-180" /> {tc("back")}
              </button>
            ) : <span />}
            {step < 3 ? (
              <button type="button" className="btn-gold" onClick={next}>{tc("next")} <ArrowRight size={16} className="rtl:rotate-180" /></button>
            ) : (
              <button type="button" className="btn-gold" disabled={submitting} onClick={submit}>{submitting ? t("submitting") : t("confirm")}</button>
            )}
          </div>
        </div>
      </div>

      {/* Summary */}
      <aside className="card h-fit p-6 lg:sticky lg:top-28">
        <h3 className="font-display text-xl text-ivory">{t("summary")}</h3>
        <dl className="mt-5 space-y-3 text-sm">
          <Row k={t("pickup")} v={fromName} />
          <Row k={t("dropoff")} v={toName} />
          <Row k={t("date")} v={date ? `${date} · ${time}` : undefined} ltr />
          <Row k={t("chooseVehicle")} v={selected?.v.name} />
          {step >= 1 && <Row k={t("passengersLabel")} v={`${form.passengers} · ${t("luggageLabel")} ${form.luggage}`} />}
        </dl>
        <div className="mt-6 border-t border-line pt-5">
          <p className="text-xs text-muted">{t("total")}</p>
          {selected ? <Price usd={selected.usd} className="font-display text-4xl text-gold" /> : <p className="font-display text-4xl text-muted">—</p>}
          <p className="mt-2 text-xs text-muted">{t("fixedPrice")}</p>
        </div>
      </aside>
    </div>
  );
}

function Row({ k, v, ltr }: { k: string; v?: string; ltr?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="text-end text-ivory" dir={ltr ? "ltr" : undefined}>{v ?? "—"}</dd>
    </div>
  );
}

function PayOption({ active, onClick, Icon, label }: { active: boolean; onClick: () => void; Icon: typeof CreditCard; label: string }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex items-center gap-4 rounded-2xl border p-5 text-start transition", active ? "border-gold bg-gold/5" : "border-line hover:border-gold/50")}>
      <span className={cn("grid h-11 w-11 place-items-center rounded-xl", active ? "bg-gold text-ink" : "bg-ivory/5 text-gold")}><Icon size={20} /></span>
      <span className="font-medium text-ivory">{label}</span>
      {active && <Check className="ms-auto text-gold" size={18} />}
    </button>
  );
}
