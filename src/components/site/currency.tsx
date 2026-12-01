"use client";

import { createContext, useContext, useState } from "react";
import { useLocale } from "next-intl";
import { formatMoney, type Currency } from "@/lib/money";

type Ctx = { currencies: Currency[]; currency: Currency; setCurrency: (code: string) => void };
const CurrencyContext = createContext<Ctx | null>(null);

export function CurrencyProvider({ currencies, initial, children }: { currencies: Currency[]; initial: string; children: React.ReactNode }) {
  const [code, setCode] = useState(initial);
  const currency = currencies.find((c) => c.code === code) ?? currencies[0] ?? { code: "USD", symbol: "$", rate: 1 };
  const setCurrency = (next: string) => {
    setCode(next);
    document.cookie = `currency=${next}; path=/; max-age=31536000; samesite=lax`;
  };
  return <CurrencyContext.Provider value={{ currencies, currency, setCurrency }}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used inside CurrencyProvider");
  return ctx;
}

/** Shows a USD base price in the visitor's chosen currency. */
export function Price({ usd, className }: { usd: number; className?: string }) {
  const { currency } = useCurrency();
  const locale = useLocale();
  return <span className={className}>{formatMoney(usd * currency.rate, currency.code, locale)}</span>;
}

export function CurrencySelect({ className }: { className?: string }) {
  const { currencies, currency, setCurrency } = useCurrency();
  return (
    <select
      aria-label="Currency"
      value={currency.code}
      onChange={(e) => setCurrency(e.target.value)}
      className={className ?? "rounded-full border border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-ivory outline-none hover:border-gold"}
    >
      {currencies.map((c) => (
        <option key={c.code} value={c.code} className="bg-ink text-ivory">
          {c.code} {c.symbol}
        </option>
      ))}
    </select>
  );
}
