/**
 * Builds DATABASE_URL from DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD when it isn't set,
 * so hosting panels only need the password entered once as its own variable.
 */
function ensureDatabaseUrl() {
  if (process.env.DATABASE_URL) return;
  const { DB_HOST = "localhost", DB_PORT = "3306", DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  if (!DB_NAME || !DB_USER || !DB_PASSWORD) return;
  process.env.DATABASE_URL = `mysql://${encodeURIComponent(DB_USER)}:${encodeURIComponent(DB_PASSWORD)}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
}
ensureDatabaseUrl();
module.exports = { ensureDatabaseUrl };
