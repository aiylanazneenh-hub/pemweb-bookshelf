import { Router } from "express";
import { pool } from "../db.js";
import { requireLogin } from "../middleware/auth.js";

const router = Router();
const MAKS_KOMENTAR = 500;

function bacaId(teks) {
  if (!/^\d+$/.test(teks)) return null;
  const id = Number(teks);
  return id > 0 && id <= 2147483647 ? id : null;
}

async function bukuAda(id) {
  const { rowCount } = await pool.query("SELECT 1 FROM books WHERE id = $1", [id]);
  return rowCount > 0;
}

async function ringkasan(bookId) {
  const { rows } = await pool.query(
    `SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float AS rata_rata,
            COUNT(*)::int AS jumlah
       FROM reviews WHERE book_id = $1`,
    [bookId]
  );
  return rows[0];
}

// Ringkasan rating semua buku sekaligus (dipakai kartu katalog). Publik.
router.get("/reviews/ringkasan", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT book_id,
            ROUND(AVG(rating)::numeric, 1)::float AS rata,
            COUNT(*)::int AS jumlah
       FROM reviews GROUP BY book_id`
  );
  const data = {};
  for (const r of rows) data[r.book_id] = { rata: r.rata, jumlah: r.jumlah };
  res.json({ success: true, data });
});

// Melihat ulasan boleh tanpa login; menulis ulasan wajib login (lihat POST di bawah)
router.get("/books/:id/reviews", async (req, res) => {
  const id = bacaId(req.params.id);
  if (!id) return res.status(400).json({ pesan: "ID buku tidak valid." });
  if (!(await bukuAda(id))) return res.status(404).json({ pesan: "Buku tidak ditemukan." });

  const { rows } = await pool.query(
    `SELECT r.id_review, r.book_id, r.user_id, u.nama, r.rating, r.komentar, r.created_at
       FROM reviews r JOIN users u ON u.id = r.user_id
      WHERE r.book_id = $1
      ORDER BY r.created_at DESC, r.id_review DESC`,
    [id]
  );
  res.json({
    success: true,
    data: rows,
    meta: await ringkasan(id), // { rata_rata, jumlah }
    message: `${rows.length} ulasan`,
  });
});

router.post("/books/:id/reviews", requireLogin, async (req, res) => {
  const id = bacaId(req.params.id);
  if (!id) return res.status(400).json({ pesan: "ID buku tidak valid." });

  const body = req.body || {};
  const rating = Number(body.rating);
  const komentar = String(body.komentar ?? "").trim();
  const errors = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = "Rating wajib 1 sampai 5.";
  if (komentar === "") errors.komentar = "Komentar tidak boleh kosong.";
  else if (komentar.length > MAKS_KOMENTAR) errors.komentar = `Komentar maksimal ${MAKS_KOMENTAR} karakter.`;
  if (Object.keys(errors).length) {
    return res.status(400).json({ pesan: "Data ulasan tidak valid.", errors });
  }

  if (!(await bukuAda(id))) return res.status(404).json({ pesan: "Buku tidak ditemukan." });

  // user_id diambil dari token, bukan dari body, supaya tidak bisa menulis atas nama orang lain
  const { rows } = await pool.query(
    `WITH baru AS (
       INSERT INTO reviews (book_id, user_id, rating, komentar)
       VALUES ($1, $2, $3, $4) RETURNING *
     )
     SELECT baru.id_review, baru.book_id, baru.user_id, u.nama, baru.rating, baru.komentar, baru.created_at
       FROM baru JOIN users u ON u.id = baru.user_id`,
    [id, req.user.id, rating, komentar]
  );
  res.status(201).json({
    success: true,
    data: rows[0],
    meta: await ringkasan(id),
    message: "Ulasan berhasil dikirim",
  });
});

export default router;