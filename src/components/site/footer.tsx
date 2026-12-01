import { getTranslations } from "next-intl/server";
import { Mail, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { ContactSettings } from "@/lib/catalog";
import { Logo } from "./logo";

export async function Footer({ contact }: { contact: ContactSettings }) {
  const t = await getTranslations();
  const services = ["airport-transfer", "business-transfer", "family-transfer", "special-events"] as const;
  return (
    <footer className="border-t border-line bg-ink-2">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo height={88} />
          <p className="mt-5 text-sm leading-7 text-muted">{t("footer.about")}</p>
        </div>
        <div>
          <h3 className="font-display text-lg text-ivory">{t("footer.quickLinks")}</h3>
          <ul className="mt-5 space-y-3 text-sm text-muted">
            <li><Link className="hover:text-gold" href="/book">{t("nav.book")}</Link></li>
            <li><Link className="hover:text-gold" href="/fleet">{t("nav.fleet")}</Link></li>
            <li><Link className="hover:text-gold" href="/destinations">{t("nav.destinations")}</Link></li>
            <li><Link className="hover:text-gold" href="/about">{t("nav.about")}</Link></li>
            <li><Link className="hover:text-gold" href="/contact">{t("nav.contact")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg text-ivory">{t("footer.servicesTitle")}</h3>
          <ul className="mt-5 space-y-3 text-sm text-muted">
            {services.map((s) => (
              <li key={s}><Link className="hover:text-gold" href={`/services/${s}`}>{t(`services.${s}.name`)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-display text-lg text-ivory">{t("footer.contactTitle")}</h3>
          <ul className="mt-5 space-y-4 text-sm text-muted">
            <li className="flex gap-3"><MapPin size={18} className="mt-0.5 shrink-0 text-gold" />{contact.address}</li>
            <li className="flex gap-3"><Phone size={18} className="shrink-0 text-gold" /><a dir="ltr" href={`tel:${contact.phone}`} className="hover:text-gold">{contact.phone}</a></li>
            <li className="flex gap-3"><Mail size={18} className="shrink-0 text-gold" /><a href={`mailto:${contact.email}`} className="hover:text-gold">{contact.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-4 py-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Lucida Travel Egypt. {t("footer.rights")}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link className="hover:text-gold" href="/legal/privacy">{t("legal.privacy")}</Link>
            <Link className="hover:text-gold" href="/legal/terms">{t("legal.terms")}</Link>
            <Link className="hover:text-gold" href="/legal/refund">{t("legal.refund")}</Link>
            <Link className="hover:text-gold" href="/legal/delivery">{t("legal.delivery")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
