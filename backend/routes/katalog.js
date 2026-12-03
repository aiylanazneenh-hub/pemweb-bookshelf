// Simpan sebagai: server/routes/katalog.js
// Endpoint (didaftarkan dengan app.use("/api", katalogRouter)):
//   GET  /api/books?q=&kategori=&tahun=&sort=
//   GET  /api/categories
//   POST /api/search-logs   body: { keyword }
import { Router } from "express";
import { pool } from "../db.js";
import { cariBuku } from "../pencarian.js"; // fungsi pencarian yang sama dengan chatbot

const router = Router();

const URUTAN_VALID = ["terbaru", "termurah", "termahal", "judul"];

/* ---------- Katalog: cari, filter, urutkan ---------- */
router.get("/books", async (req, res, next) => {
  try {
    const kata = (req.query.q || "").trim();
    const kategori = parseInt(req.query.kategori, 10) || 0; // 0 = semua kategori
    const tahun = parseInt(req.query.tahun, 10) || 0; // 0 = semua tahun
    const urut = URUTAN_VALID.includes(req.query.sort) ? req.query.sort : "terbaru";

    const [hasil, jumlah, daftarTahun] = await Promise.all([
      cariBuku({ kata, kategori, tahun, urut }), // judul + penulis, semua kata harus cocok
      pool.query("SELECT COUNT(*)::int AS total FROM books"),
      pool.query(
        "SELECT DISTINCT tahun_terbit FROM books WHERE tahun_terbit IS NOT NULL ORDER BY tahun_terbit DESC"
      ),
    ]);

    res.json({
      success: true,
      data: hasil,
      meta: {
        total_semua: jumlah.rows[0].total,
        daftar_tahun: daftarTahun.rows.map((r) => r.tahun_terbit),
      },
      message: `${hasil.length} buku ditemukan`,
    });
  } catch (err) {
    next(err);
  }
});

/* ---------- Daftar kategori ---------- */
router.get("/categories", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT id, nama_kategori FROM categories ORDER BY id");
    res.json({ success: true, data: rows, message: "OK" });
  } catch (err) {
    next(err);
  }
});

/* ---------- Catat kata kunci pencarian (tabel search_logs) ---------- */
router.post("/search-logs", async (req, res, next) => {
  try {
    const keyword = (req.body.keyword || "").trim().toLowerCase();
    if (keyword.length < 3) {
      return res.status(400).json({ pesan: "Kata kunci minimal 3 huruf" });
    }

    // user_id diisi null dulu (pengunjung). Setelah login Orang 4 jadi, ganti
    // dengan id pengguna yang sedang login.
    const { rows } = await pool.query(
      "INSERT INTO search_logs (user_id, keyword) VALUES ($1, $2) RETURNING id_log, keyword, searched_at",
      [null, keyword.slice(0, 255)]
    );
    res.status(201).json({ success: true, data: rows[0], message: "Pencarian dicatat" });
  } catch (err) {
    next(err);
  }
});

export default router;