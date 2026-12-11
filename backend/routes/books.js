// CRUD buku untuk admin (dipakai admin.html), langsung ke database Supabase.
//   POST   /api/books        tambah buku
//   PUT    /api/books/:id    ubah buku
//   DELETE /api/books/:id    hapus buku (ulasan, wishlist, dan view miliknya ikut dihapus)
// GET /api/books dan GET /api/categories ada di katalog.js, GET /api/books/:id di bookDetail.js.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Router } from "express";
import { pool } from "../db.js";
import { requireLogin, requireAdmin } from "../middleware/auth.js";

const router = Router();

// ---------- status_stok dihitung otomatis dari stok ----------
const BATAS_STOK_TERBATAS = 5; // 1..5 = stok_terbatas, di atas 5 = tersedia
export function hitungStatusStok(stok) {
  if (stok <= 0) return "habis";
  if (stok <= BATAS_STOK_TERBATAS) return "stok_terbatas";
  return "tersedia";
}

// ---------- validasi ----------
function validasiBuku(body) {
  const errors = {};
  const judul = String(body.judul ?? "").trim();
  const penulis = String(body.penulis ?? "").trim();
  const kategori_id = Number(body.kategori_id);
  const harga = Number(body.harga);
  const stok = Number(body.stok);
  const tahun_terbit = Number(body.tahun_terbit);
  const tahunMaks = new Date().getFullYear() + 1;

  if (!judul) errors.judul = "Judul wajib diisi.";
  if (!penulis) errors.penulis = "Penulis wajib diisi.";
  if (!Number.isInteger(kategori_id) || kategori_id <= 0) errors.kategori_id = "Kategori wajib dipilih.";
  if (!Number.isInteger(harga) || harga <= 0) errors.harga = "Harga harus bilangan bulat lebih dari 0.";
  if (!Number.isInteger(stok) || stok < 0) errors.stok = "Stok tidak boleh negatif.";
  if (!Number.isInteger(tahun_terbit) || tahun_terbit < 1000 || tahun_terbit > tahunMaks)
    errors.tahun_terbit = `Tahun terbit harus antara 1000 dan ${tahunMaks}.`;

  return {
    errors,
    data: {
      judul, penulis, kategori_id, harga, stok, tahun_terbit,
      status_stok: hitungStatusStok(stok),
      deskripsi: String(body.deskripsi ?? "").trim(),
    },
  };
}

async function kategoriAda(id) {
  const { rowCount } = await pool.query("SELECT 1 FROM categories WHERE id = $1", [id]);
  return rowCount > 0;
}

// id di URL harus bilangan bulat positif yang muat di kolom integer
function bacaId(teks) {
  if (!/^\d+$/.test(teks)) return null;
  const id = Number(teks);
  return id > 0 && id <= 2147483647 ? id : null;
}

// ---------- cover unggahan ----------
const IMG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend/public/img");
const MAKS_GAMBAR = 3 * 1024 * 1024;
const EKSTENSI = { jpeg: "jpg", png: "png", webp: "webp" };

function simpanCover(dataUrl) {
  const cocok = /^data:image\/(jpeg|png|webp);base64,/.exec(String(dataUrl));
  if (!cocok) return { error: "Format gambar harus PNG, JPG, atau WEBP." };
  const buf = Buffer.from(dataUrl.slice(cocok[0].length), "base64");
  if (buf.length === 0) return { error: "File gambar kosong." };
  if (buf.length > MAKS_GAMBAR) return { error: "Ukuran gambar maksimal 3 MB." };
  const nama = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EKSTENSI[cocok[1]]}`;
  fs.mkdirSync(IMG_DIR, { recursive: true });
  fs.writeFileSync(path.join(IMG_DIR, nama), buf);
  return { url: `/img/${nama}` };
}

// hanya menghapus file hasil unggahan admin (upload-*), bukan cover bawaan
function hapusCoverUnggahan(url) {
  if (!/^\/img\/upload-[\w.-]+$/.test(url || "")) return;
  try { fs.unlinkSync(path.join(IMG_DIR, path.basename(url))); } catch { /* sudah tidak ada */ }
}

const gagal = (res, errors) =>
  res.status(400).json({ pesan: "Data buku tidak valid.", errors });

// ---------- POST /api/books ----------
router.post("/books", requireLogin, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const { errors, data } = validasiBuku(body);
  if (!errors.kategori_id && !(await kategoriAda(data.kategori_id))) {
    errors.kategori_id = "Kategori tidak ditemukan.";
  }
  if (Object.keys(errors).length) return gagal(res, errors);

  let cover_img = "";
  if (body.cover_data) {
    const hasil = simpanCover(body.cover_data);
    if (hasil.error) return gagal(res, { cover_img: hasil.error });
    cover_img = hasil.url;
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO books (judul, penulis, cover_img, deskripsi, harga, kategori_id,
                          stok, status_stok, tahun_terbit, jumlah_dipilih, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,NOW())
       RETURNING *`,
      [data.judul, data.penulis, cover_img, data.deskripsi, data.harga, data.kategori_id,
       data.stok, data.status_stok, data.tahun_terbit]
    );
    res.status(201).json({ success: true, data: rows[0], message: "Buku berhasil ditambahkan" });
  } catch (err) {
    hapusCoverUnggahan(cover_img); // jangan tinggalkan file yatim kalau insert gagal
    throw err; // Express 5 meneruskan ke error handler di server.js
  }
});

// ---------- PUT /api/books/:id ----------
router.put("/books/:id", requireLogin, requireAdmin, async (req, res) => {
  const id = bacaId(req.params.id);
  if (!id) return res.status(400).json({ pesan: "ID buku tidak valid." });

  const lama = await pool.query("SELECT cover_img FROM books WHERE id = $1", [id]);
  if (lama.rowCount === 0) return res.status(404).json({ pesan: "Buku tidak ditemukan." });

  const body = req.body || {};
  const { errors, data } = validasiBuku(body);
  if (!errors.kategori_id && !(await kategoriAda(data.kategori_id))) {
    errors.kategori_id = "Kategori tidak ditemukan.";
  }
  if (Object.keys(errors).length) return gagal(res, errors);

  const coverLama = lama.rows[0].cover_img;
  let cover_img = coverLama;
  if (body.cover_data) {
    const hasil = simpanCover(body.cover_data);
    if (hasil.error) return gagal(res, { cover_img: hasil.error });
    cover_img = hasil.url;
  }

  try {
    const { rows } = await pool.query(
      `UPDATE books
          SET judul=$1, penulis=$2, deskripsi=$3, harga=$4, kategori_id=$5,
              stok=$6, status_stok=$7, tahun_terbit=$8, cover_img=$9
        WHERE id=$10
        RETURNING *`,
      [data.judul, data.penulis, data.deskripsi, data.harga, data.kategori_id,
       data.stok, data.status_stok, data.tahun_terbit, cover_img, id]
    );
    if (cover_img !== coverLama) hapusCoverUnggahan(coverLama); // buang unggahan lama yang diganti
    res.json({ success: true, data: rows[0], message: "Buku berhasil diperbarui" });
  } catch (err) {
    if (cover_img !== coverLama) hapusCoverUnggahan(cover_img);
    throw err;
  }
});

// ---------- DELETE /api/books/:id ----------
router.delete("/books/:id", requireLogin, requireAdmin, async (req, res) => {
  const id = bacaId(req.params.id);
  if (!id) return res.status(400).json({ pesan: "ID buku tidak valid." });

  const client = await pool.connect();
  let dihapus;
  try {
    await client.query("BEGIN");
    // anak-anaknya dihapus dulu (satu transaksi: berhasil semua atau batal semua)
    await client.query("DELETE FROM reviews    WHERE book_id = $1", [id]);
    await client.query("DELETE FROM wishlist   WHERE book_id = $1", [id]);
    await client.query("DELETE FROM book_views WHERE book_id = $1", [id]);
    const hasil = await client.query("DELETE FROM books WHERE id = $1 RETURNING *", [id]);
    if (hasil.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ pesan: "Buku tidak ditemukan." });
    }
    await client.query("COMMIT");
    dihapus = hasil.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  hapusCoverUnggahan(dihapus.cover_img);
  res.json({ success: true, data: dihapus, message: "Buku berhasil dihapus" });
});

export default router;