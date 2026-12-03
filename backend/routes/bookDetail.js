// Simpan sebagai: server/routes/bookDetail.js  (Orang 3)
// Endpoint (didaftarkan dengan app.use("/api", bookDetailRouter)):
//   GET /api/books/:id   -> detail satu buku (dipakai modal "Lihat Detail")
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/books/:id", async (req, res, next) => {
  try {
    // id harus bilangan bulat positif; nilai lain (mis. "abc") ditolak sebelum menyentuh database
    if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ pesan: "ID buku tidak valid" });
    }
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id > 2147483647) {
      return res.status(404).json({ pesan: "Buku tidak ditemukan" });
    }

    const { rows } = await pool.query(
      `SELECT b.*, k.nama_kategori
         FROM books b
         LEFT JOIN categories k ON k.id = b.kategori_id
        WHERE b.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ pesan: "Buku tidak ditemukan" });
    }

    res.json({ success: true, data: rows[0], message: "OK" });
  } catch (err) {
    next(err);
  }
});

export default router;