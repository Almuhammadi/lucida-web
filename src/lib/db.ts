import { PrismaClient } from "@prisma/client";

// Allow DB_HOST/DB_NAME/DB_USER/DB_PASSWORD instead of a single DATABASE_URL.
if (!process.env.DATABASE_URL && process.env.DB_NAME && process.env.DB_USER && process.env.DB_PASSWORD) {
  const { DB_HOST = "localhost", DB_PORT = "3306", DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  process.env.DATABASE_URL = `mysql://${encodeURIComponent(DB_USER)}:${encodeURIComponent(DB_PASSWORD)}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
