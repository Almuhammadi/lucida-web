"use server";

import { revalidatePath } from "next/cache";
import { BookingStatus, PaymentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { audit, requireAdmin } from "@/lib/admin/auth";

export async function updateBooking(id: string, data: FormData) {
  const admin = await requireAdmin();
  const status = String(data.get("status")) as BookingStatus;
  const paymentStatus = String(data.get("paymentStatus")) as PaymentStatus;
  const changes = {
    status: Object.values(BookingStatus).includes(status) ? status : undefined,
    paymentStatus: Object.values(PaymentStatus).includes(paymentStatus) ? paymentStatus : undefined,
    driverName: String(data.get("driverName") ?? "").trim() || null,
    driverPhone: String(data.get("driverPhone") ?? "").trim() || null,
    adminNotes: String(data.get("adminNotes") ?? "").trim() || null,
  };
  await db.booking.update({ where: { id }, data: changes });
  await audit(admin.sub, "update", "booking", id, changes);
  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
}
