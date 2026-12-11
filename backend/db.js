import "dotenv/config";
import pg from "pg";

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "false" ? false : { rejectUnauthorized: false },
  connectionTimeoutMillis: 30000, // gagal setelah 8 detik, bukan menggantung
  idleTimeoutMillis: 30000,
  max: 3,
});