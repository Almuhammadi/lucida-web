"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Menu, X, Phone } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { locales, localeNames, type Locale } from "@/i18n/routing";
import type { ContactSettings } from "@/lib/catalog";
import { CurrencySelect } from "./currency";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

export function Header({ contact }: { contact: ContactSettings }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: "/", label: t("home") },
    { href: "/services/airport-transfer", label: t("services") },
    { href: "/fleet", label: t("fleet") },
    { href: "/destinations", label: t("destinations") },
    { href: "/about", label: t("about") },
    { href: "/contact", label: t("contact") },
  ];

  const switchLocale = (next: string) => router.replace(pathname, { locale: next as Locale });

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open ? "border-b border-line bg-ink/90 backdrop-blur-xl" : "bg-gradient-to-b from-ink/80 to-transparent",
      )}
    >
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Link href="/" aria-label="Lucida Travel Egypt">
          <Logo height={64} />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "text-sm text-ivory/80 transition hover:text-gold",
                (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href.split("/").slice(0, 2).join("/"))) && "text-gold",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <select
            aria-label={t("language")}
            value={locale}
            onChange={(e) => switchLocale(e.target.value)}
            className="rounded-full border border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-ivory outline-none hover:border-gold"
          >
            {locales.map((l) => (
              <option key={l} value={l} className="bg-ink">
                {localeNames[l]}
              </option>
            ))}
          </select>
          <CurrencySelect />
          <Link href="/book" className="btn-gold !py-2.5">
            {t("book")}
          </Link>
        </div>

        <button className="text-ivory lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {open && (
        <div className="container-x pb-8 lg:hidden">
          <nav className="flex flex-col divide-y divide-line">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="py-4 text-lg text-ivory hover:text-gold">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <select
              aria-label={t("language")}
              value={locale}
              onChange={(e) => switchLocale(e.target.value)}
              className="rounded-full border border-white/15 bg-transparent px-4 py-2 text-sm text-ivory"
            >
              {locales.map((l) => (
                <option key={l} value={l} className="bg-ink">
                  {localeNames[l]}
                </option>
              ))}
            </select>
            <CurrencySelect className="rounded-full border border-white/15 bg-transparent px-4 py-2 text-sm text-ivory" />
          </div>
          <div className="mt-6 grid gap-3">
            <Link href="/book" className="btn-gold">
              {t("book")}
            </Link>
            <a href={`tel:${contact.phone}`} className="btn-ghost" dir="ltr">
              <Phone size={16} /> {contact.phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
