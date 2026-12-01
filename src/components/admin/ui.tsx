import { cn } from "@/lib/utils";

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-display text-3xl">{title}</h1>
      {children}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-500/15 text-amber-300",
  NEW: "bg-sky-500/15 text-sky-300",
  CONFIRMED: "bg-emerald-500/15 text-emerald-300",
  DRIVER_ASSIGNED: "bg-violet-500/15 text-violet-300",
  IN_PROGRESS: "bg-blue-500/15 text-blue-300",
  COMPLETED: "bg-ivory/10 text-ivory/70",
  CANCELLED: "bg-red-500/15 text-red-300",
  NO_SHOW: "bg-red-500/15 text-red-300",
  PAID: "bg-emerald-500/15 text-emerald-300",
  UNPAID: "bg-ivory/10 text-ivory/60",
  FAILED: "bg-red-500/15 text-red-300",
  REFUNDED: "bg-amber-500/15 text-amber-300",
};

export function Badge({ value }: { value: string }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", STATUS_COLORS[value] ?? "bg-ivory/10")}>{value.replace(/_/g, " ").toLowerCase()}</span>;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-line text-start text-xs uppercase tracking-wider text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
