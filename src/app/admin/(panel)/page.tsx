import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { Badge, PageTitle, Table } from "@/components/admin/ui";

export default async function Dashboard() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [newCount, upcoming, monthPaid, unread, recent, unpricedLocations] = await Promise.all([
    db.booking.count({ where: { status: { in: ["NEW", "PENDING_PAYMENT"] } } }),
    db.booking.count({ where: { pickupAt: { gte: now }, status: { notIn: ["CANCELLED", "NO_SHOW"] } } }),
    db.booking.aggregate({ _sum: { chargeAmount: true }, where: { createdAt: { gte: monthStart }, paymentStatus: "PAID" } }),
    db.contactMessage.count({ where: { isRead: false } }),
    db.booking.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.location.count({ where: { isActive: true, routesFrom: { none: {} }, routesTo: { none: {} } } }),
  ]);
  const stats = [
    { label: "Need action", value: newCount, href: "/admin/bookings?status=NEW" },
    { label: "Upcoming trips", value: upcoming, href: "/admin/bookings?when=upcoming" },
    { label: "Paid this month", value: formatMoney(Number(monthPaid._sum.chargeAmount ?? 0), "EGP"), href: "/admin/bookings" },
    { label: "Unread messages", value: unread, href: "/admin/messages" },
  ];
  return (
    <>
      <PageTitle title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card p-6 hover:border-gold/50">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-2 font-display text-3xl text-gold">{s.value}</p>
          </Link>
        ))}
      </div>
      {unpricedLocations > 0 && (
        <p className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {unpricedLocations} locations have no prices yet, so customers can&apos;t book them online. <Link href="/admin/prices" className="underline">Add prices</Link>
        </p>
      )}
      <h2 className="mb-4 mt-10 font-display text-xl">Latest bookings</h2>
      <Table head={["Reference", "Customer", "Route", "Pickup", "Status", "Payment"]}>
        {recent.map((b) => (
          <tr key={b.id} className="hover:bg-ivory/5">
            <td className="px-4 py-3"><Link href={`/admin/bookings/${b.id}`} className="text-gold">{b.reference}</Link></td>
            <td className="px-4 py-3">{b.customerName}</td>
            <td className="px-4 py-3">{b.fromName} → {b.toName}</td>
            <td className="px-4 py-3 whitespace-nowrap">{b.pickupAt.toLocaleString("en-GB", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" })}</td>
            <td className="px-4 py-3"><Badge value={b.status} /></td>
            <td className="px-4 py-3"><Badge value={b.paymentStatus} /></td>
          </tr>
        ))}
        {!recent.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No bookings yet.</td></tr>}
      </Table>
    </>
  );
}
