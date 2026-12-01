export type Currency = { code: string; symbol: string; rate: number };

export function convert(usd: number, currency: Currency) {
  return usd * currency.rate;
}

export function formatMoney(amount: number, code: string, locale = "en") {
  const intlLocale = locale === "ar" ? "ar-EG" : locale;
  const digits = code === "EGP" || code === "RUB" ? 0 : 2;
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

/** EGP amounts are rounded up to the next 5 pounds so card charges look clean. */
export function roundCharge(amount: number, code: string) {
  if (code === "EGP") return Math.ceil(amount / 5) * 5;
  return Math.round(amount * 100) / 100;
}
