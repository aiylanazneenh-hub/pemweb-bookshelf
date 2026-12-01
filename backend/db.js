// Simpan sebagai: server/db.js  (dibuat Orang 1, kalau belum ada pakai ini)
import "dotenv/config";
import pg from "pg";

// Supabase mewajibkan koneksi SSL. Kalau memakai PostgreSQL di komputer sendiri
// (tanpa SSL), isi DB_SSL=false di file .env
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === "false" ? false : { rejectUnauthorized: false },
});