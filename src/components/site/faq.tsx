import { ChevronDown } from "lucide-react";

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-ink-2">
      {items.map((item, i) => (
        <details key={i} className="group p-6" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-start font-medium text-ivory">
            {item.q}
            <ChevronDown size={18} className="shrink-0 text-gold transition group-open:rotate-180" />
          </summary>
          <p className="mt-4 text-sm leading-7 text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
