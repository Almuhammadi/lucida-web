import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getContact } from "@/lib/catalog";
import { waLink } from "@/lib/utils";
import { PageHero } from "@/components/site/section";
import { ContactForm } from "@/components/site/contact-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const c = await getContact();
  const items = [
    { Icon: Phone, label: t("contact.phone"), value: c.phone, href: `tel:${c.phone}`, ltr: true },
    { Icon: MessageCircle, label: t("common.whatsapp"), value: c.whatsapp, href: waLink(c.whatsapp), ltr: true },
    { Icon: Mail, label: t("contact.email"), value: c.email, href: `mailto:${c.email}`, ltr: true },
    { Icon: MapPin, label: t("contact.address"), value: c.address, href: `https://maps.google.com/?q=${encodeURIComponent(c.address)}`, ltr: false },
  ];
  return (
    <>
      <PageHero eyebrow={t("common.available247")} title={t("contact.title")} subtitle={t("contact.subtitle")} />
      <section className="container-x grid gap-8 pb-24 lg:grid-cols-[1fr_1.3fr]">
        <div className="grid gap-4 self-start">
          {items.map(({ Icon, label, value, href, ltr }) => (
            <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="card flex items-center gap-4 p-5 transition hover:border-gold/60">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold"><Icon size={20} /></span>
              <span>
                <span className="block text-xs text-muted">{label}</span>
                <span className="block text-ivory" dir={ltr ? "ltr" : undefined}>{value}</span>
              </span>
            </a>
          ))}
        </div>
        <ContactForm />
      </section>
    </>
  );
}
