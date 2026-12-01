import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { Playfair_Display, Inter, Cairo, El_Messiri } from "next/font/google";
import { routing, rtlLocales, type Locale } from "@/i18n/routing";
import { getContact, getCurrencies } from "@/lib/catalog";
import { CurrencyProvider } from "@/components/site/currency";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { WhatsAppFab } from "@/components/site/whatsapp-fab";
import "../globals.css";

const display = Playfair_Display({ subsets: ["latin", "cyrillic"], variable: "--font-display", display: "swap" });
const sans = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-sans", display: "swap" });
const arabic = Cairo({ subsets: ["arabic", "latin"], variable: "--font-arabic", display: "swap" });
const arabicDisplay = El_Messiri({ subsets: ["arabic", "latin"], variable: "--font-arabic-display", display: "swap" });

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    metadataBase: new URL(base),
    title: { default: t("title"), template: `%s | Lucida Travel Egypt` },
    description: t("description"),
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])),
    },
    openGraph: { title: t("title"), description: t("description"), siteName: "Lucida Travel Egypt", locale },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [currencies, contact, cookieStore] = await Promise.all([getCurrencies(), getContact(), cookies()]);
  const saved = cookieStore.get("currency")?.value;
  const initialCurrency = currencies.find((c) => c.code === saved)?.code ?? (locale === "ru" ? "USD" : "USD");
  const dir = rtlLocales.includes(locale as Locale) ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={dir} className={`${display.variable} ${sans.variable} ${arabic.variable} ${arabicDisplay.variable}`}>
      <body className="min-h-screen">
        <NextIntlClientProvider>
          <CurrencyProvider currencies={currencies} initial={initialCurrency}>
            <Header contact={contact} />
            <main>{children}</main>
            <Footer contact={contact} />
            <WhatsAppFab phone={contact.whatsapp} />
          </CurrencyProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
