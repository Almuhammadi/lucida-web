"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, signSession } from "@/lib/session";

/** First-run only: creates the owner account when no admin exists yet. */
export async function createOwner(_: unknown, data: FormData) {
  if ((await db.adminUser.count()) > 0) return { error: "An admin account already exists. Please sign in." };
  const name = String(data.get("name") ?? "").trim() || "Admin";
  const email = String(data.get("email") ?? "").trim().toLowerCase();
  const password = String(data.get("password") ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid email." };
  if (password.length < 10) return { error: "Use at least 10 characters for the password." };
  const user = await db.adminUser.create({ data: { name, email, role: "OWNER", passwordHash: await bcrypt.hash(password, 10) } });
  const token = await signSession({ sub: user.id, email: user.email, name: user.name, role: user.role });
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect("/admin");
}
