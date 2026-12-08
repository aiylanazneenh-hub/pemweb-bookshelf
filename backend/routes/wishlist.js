import express from 'express';
import { pool as db } from '../db.js';
import { requireLogin } from '../middleware/auth.js';

const router = express.Router();
router.use(requireLogin);

// GET /api/wishlist -> daftar buku di wishlist milik user
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT b.*, w.created_at AS ditambahkan_pada
       FROM wishlist w JOIN books b ON b.id = w.book_id
       WHERE w.user_id = $1 ORDER BY w.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  }
});

// POST /api/wishlist  body: { book_id } -> tambah + jumlah_dipilih naik
router.post('/', async (req, res) => {
  const bookId = Number(req.body.book_id);
  if (!bookId) return res.status(400).json({ pesan: 'book_id wajib diisi' });

  const client = await db.connect();
  try {
    const book = await client.query('SELECT id FROM books WHERE id = $1', [bookId]);
    if (!book.rows.length) return res.status(404).json({ pesan: 'Buku tidak ditemukan' });

    await client.query('BEGIN');
    await client.query('INSERT INTO wishlist (user_id, book_id) VALUES ($1, $2)', [req.user.id, bookId]);
    await client.query('UPDATE books SET jumlah_dipilih = jumlah_dipilih + 1 WHERE id = $1', [bookId]);
    await client.query('COMMIT');
    res.status(201).json({ pesan: 'Ditambahkan ke wishlist' });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505')
      return res.status(409).json({ pesan: 'Buku sudah ada di wishlist' });
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  } finally {
    client.release();
  }
});

// DELETE /api/wishlist/:bookId -> hapus + jumlah_dipilih turun
router.delete('/:bookId', async (req, res) => {
  const bookId = Number(req.params.bookId);
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const del = await client.query(
      'DELETE FROM wishlist WHERE user_id = $1 AND book_id = $2',
      [req.user.id, bookId]
    );
    if (del.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ pesan: 'Buku tidak ada di wishlist' });
    }
    await client.query(
      'UPDATE books SET jumlah_dipilih = GREATEST(jumlah_dipilih - 1, 0) WHERE id = $1',
      [bookId]
    );
    await client.query('COMMIT');
    res.json({ pesan: 'Dihapus dari wishlist' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  } finally {
    client.release();
  }
});

export default router;