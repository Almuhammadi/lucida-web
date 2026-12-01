import { defineRouting } from "next-intl/routing";

export const locales = ["en", "ar", "ru"] as const;
export type Locale = (typeof locales)[number];
export const rtlLocales: Locale[] = ["ar"];

export const localeNames: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  ru: "Русский",
};

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
});
