import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE = "lucida_admin";

/** AUTH_SECRET if set; otherwise derived from the database password, which only the server knows. */
function secret() {
  const s = process.env.AUTH_SECRET || (process.env.DB_PASSWORD || process.env.DATABASE_URL ? `lucida:${process.env.DB_PASSWORD ?? process.env.DATABASE_URL}` : undefined);
  if (!s && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s ?? "dev-secret-change-me");
}

export type AdminSession = { sub: string; email: string; name: string; role: string };

export async function signSession(payload: AdminSession) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret());
}

export async function verifySession(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as AdminSession;
  } catch {
    return null;
  }
}
