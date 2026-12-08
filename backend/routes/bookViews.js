import express from 'express';
import { pool as db } from '../db.js';
import { optionalLogin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/book-views  body: { book_id } -> dipanggil tiap modal buku dibuka
router.post('/', optionalLogin, async (req, res) => {
  try {
    const bookId = Number(req.body.book_id);
    if (!bookId) return res.status(400).json({ pesan: 'book_id wajib diisi' });

    const book = await db.query('SELECT id FROM books WHERE id = $1', [bookId]);
    if (!book.rows.length) return res.status(404).json({ pesan: 'Buku tidak ditemukan' });

    await db.query('INSERT INTO book_views (book_id, user_id) VALUES ($1, $2)', [
      bookId,
      req.user ? req.user.id : null,
    ]);
    res.status(201).json({ pesan: 'View tercatat' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  }
});

export default router;