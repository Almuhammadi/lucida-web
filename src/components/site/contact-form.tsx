"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";

export function ContactForm() {
  const t = useTranslations();
  const locale = useLocale();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, locale }) });
    setState(res.ok ? "sent" : "error");
  }

  if (state === "sent")
    return (
      <div className="card flex items-center gap-4 p-8 text-ivory">
        <CheckCircle2 className="text-gold" /> {t("contact.sent")}
      </div>
    );

  return (
    <form onSubmit={submit} className="card grid gap-4 p-8">
      <h2 className="font-display text-2xl text-ivory">{t("contact.formTitle")}</h2>
      <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="label">{t("contact.name")}</span><input name="name" required minLength={2} className="field" /></label>
        <label><span className="label">{t("booking.email")}</span><input name="email" type="email" required className="field" dir="ltr" /></label>
      </div>
      <label><span className="label">{t("booking.phone")} <span className="text-muted">({t("booking.optional")})</span></span><input name="phone" className="field" dir="ltr" /></label>
      <label><span className="label">{t("contact.message")}</span><textarea name="message" required minLength={5} rows={5} className="field" /></label>
      {state === "error" && <p className="text-sm text-red-400">{t("booking.errors.generic")}</p>}
      <button className="btn-gold justify-self-start" disabled={state === "sending"}>{state === "sending" ? t("common.loading") : t("contact.send")}</button>
    </form>
  );
}
