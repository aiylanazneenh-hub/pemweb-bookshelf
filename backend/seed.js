// Mengisi tabel categories dan books dari frontend/src/data/books.js (data dummy tim).
// Jalankan sekali dari folder backend:  node seed.js
// Aman dijalankan ulang: baris yang id-nya sudah ada dilewati (ON CONFLICT DO NOTHING).
import { pool } from "./db.js";
import { books, categories } from "../frontend/src/data/books.js";

// aturan sama dengan hitungStatusStok() di routes/books.js
const statusStok = (stok) => (stok <= 0 ? "habis" : stok <= 5 ? "stok_terbatas" : "tersedia");

export async function seed(db) {
  for (const c of categories) {
    await db.query(
      `INSERT INTO categories (id, nama_kategori, status_kategori)
       VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING`,
      [c.id, c.nama_kategori, c.status_kategori || "aktif"]
    );
  }
  for (const b of books) {
    await db.query(
      `INSERT INTO books (id, judul, penulis, cover_img, deskripsi, harga, kategori_id,
                          stok, status_stok, tahun_terbit, jumlah_dipilih, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,$11) ON CONFLICT (id) DO NOTHING`,
      [b.id, b.judul, b.penulis, b.cover_img, b.deskripsi, b.harga, b.kategori_id,
       b.stok, statusStok(b.stok), b.tahun_terbit, b.created_at]
    );
  }
  // supaya id otomatis berikutnya tidak bentrok dengan id yang sudah dimasukkan
  await db.query(`SELECT setval(pg_get_serial_sequence('categories','id'), (SELECT MAX(id) FROM categories))`);
  await db.query(`SELECT setval(pg_get_serial_sequence('books','id'), (SELECT MAX(id) FROM books))`);
  console.log(`Seed selesai: ${categories.length} kategori, ${books.length} buku`);
}

// jalan otomatis hanya kalau file ini dijalankan langsung
if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  seed(pool).then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
}