/**
 * Builds DATABASE_URL from DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD when it isn't set,
 * so hosting panels only need the password entered once as its own variable.
 */
const fs = require("node:fs");
const path = require("node:path");

/** Plain `node` doesn't read .env files (hosting panels write their variables there), so load them here. */
function loadDotEnv() {
  for (const name of [".env", ".env.local", ".env.production"]) {
    const file = path.join(process.cwd(), name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]] !== undefined) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      process.env[m[1]] = v;
    }
  }
}

function ensureDatabaseUrl() {
  loadDotEnv();
  if (process.env.DATABASE_URL) return;
  const { DB_HOST = "localhost", DB_PORT = "3306", DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  if (!DB_NAME || !DB_USER || !DB_PASSWORD) return;
  process.env.DATABASE_URL = `mysql://${encodeURIComponent(DB_USER)}:${encodeURIComponent(DB_PASSWORD)}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
}
ensureDatabaseUrl();
module.exports = { ensureDatabaseUrl, loadDotEnv };
