"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftRight, CalendarDays, MapPin } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import type { LocationDTO } from "@/lib/catalog";

export function QuickBook({ locations, pickupIds }: { locations: LocationDTO[]; pickupIds: string[] }) {
  const t = useTranslations("booking");
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const pickups = locations.filter((l) => pickupIds.includes(l.id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    if (date) q.set("date", date);
    router.push(`/book?${q.toString()}`);
  };

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-3xl border border-white/10 bg-ink/70 p-4 backdrop-blur-xl md:grid-cols-[1fr_auto_1fr_200px_auto] md:items-end">
      <div>
        <label className="label flex items-center gap-1.5"><MapPin size={13} className="text-gold" />{t("pickup")}</label>
        <select className="field" value={from} onChange={(e) => setFrom(e.target.value)}>
          <option value="">{t("selectPickup")}</option>
          {pickups.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
      <button type="button" onClick={() => { setFrom(to); setTo(from); }} aria-label={t("swap")} className="mx-auto hidden h-11 w-11 place-items-center rounded-full border border-line text-gold hover:border-gold md:grid">
        <ArrowLeftRight size={16} />
      </button>
      <div>
        <label className="label flex items-center gap-1.5"><MapPin size={13} className="text-gold" />{t("dropoff")}</label>
        <select className="field" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">{t("selectDropoff")}</option>
          {pickups.filter((l) => l.id !== from).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label flex items-center gap-1.5"><CalendarDays size={13} className="text-gold" />{t("date")}</label>
        <input type="date" className="field" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
      </div>
      <button className="btn-gold h-[46px]">{t("getPrice")}</button>
    </form>
  );
}
