// Runs migrations and the first-time data import with DATABASE_URL resolved from DB_* variables.
require("./db-env.cjs");
const { execSync } = require("node:child_process");
if (!process.env.DATABASE_URL) {
  console.warn("[prepare-db] No database configured (DATABASE_URL or DB_* variables): skipping migrations.");
  process.exit(0);
}
execSync("npx prisma migrate deploy", { stdio: "inherit" });
execSync("npx tsx prisma/seed.ts --if-empty", { stdio: "inherit" });
