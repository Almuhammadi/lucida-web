import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, verifySession } from "@/lib/session";

export async function requireAdmin() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  if (!session) redirect("/admin/login");
  return session;
}

export async function audit(adminId: string, action: string, entity: string, entityId?: string, details?: object) {
  await db.auditLog.create({ data: { adminId, action, entity, entityId, details } });
}
