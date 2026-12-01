import Link from "next/link";
import { BookingStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { Badge, PageTitle, Table } from "@/components/admin/ui";

type Props = { searchParams: Promise<{ status?: string; q?: string; when?: string }> };

export default async function BookingsPage({ searchParams }: Props) {
  const { status, q, when } = await searchParams;
  const where: Prisma.BookingWhereInput = {};
  if (status && status in BookingStatus) where.status = status as BookingStatus;
  if (when === "upcoming") where.pickupAt = { gte: new Date() };
  if (q) where.OR = [{ reference: { contains: q } }, { customerName: { contains: q } }, { customerEmail: { contains: q } }, { phone: { contains: q } }];
  const bookings = await db.booking.findMany({ where, orderBy: when === "upcoming" ? { pickupAt: "asc" } : { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageTitle title="Bookings">
        <form className="flex flex-wrap gap-2">
          <input name="q" defaultValue={q} placeholder="Search reference, name, phone" className="field !w-64" />
          <select name="status" defaultValue={status ?? ""} className="field !w-44">
            <option value="">All statuses</option>
            {Object.values(BookingStatus).map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
          <select name="when" defaultValue={when ?? ""} className="field !w-40">
            <option value="">Newest first</option>
            <option value="upcoming">Upcoming trips</option>
          </select>
          <button className="btn-gold">Filter</button>
        </form>
      </PageTitle>
      <Table head={["Reference", "Customer", "Phone", "Route", "Vehicle", "Pickup (Cairo)", "Amount", "Status", "Payment"]}>
        {bookings.map((b) => (
          <tr key={b.id} className="hover:bg-ivory/5">
            <td className="whitespace-nowrap px-4 py-3"><Link href={`/admin/bookings/${b.id}`} className="text-gold">{b.reference}</Link></td>
            <td className="px-4 py-3">{b.customerName}</td>
            <td className="whitespace-nowrap px-4 py-3" dir="ltr">{b.phoneCountry} {b.phone}</td>
            <td className="px-4 py-3">{b.fromName} → {b.toName}</td>
            <td className="px-4 py-3">{b.vehicleName}</td>
            <td className="whitespace-nowrap px-4 py-3">{b.pickupAt.toLocaleString("en-GB", { timeZone: "Africa/Cairo", dateStyle: "medium", timeStyle: "short" })}</td>
            <td className="whitespace-nowrap px-4 py-3">{formatMoney(Number(b.chargeAmount), b.chargeCurrency)} <span className="text-xs text-muted">{b.paymentMethod.toLowerCase()}</span></td>
            <td className="px-4 py-3"><Badge value={b.status} /></td>
            <td className="px-4 py-3"><Badge value={b.paymentStatus} /></td>
          </tr>
        ))}
        {!bookings.length && <tr><td colSpan={9} className="px-4 py-8 text-center text-muted">No bookings found.</td></tr>}
      </Table>
    </>
  );
}
