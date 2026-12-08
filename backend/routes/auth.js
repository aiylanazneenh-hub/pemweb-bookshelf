import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool as db } from '../db.js';
import { requireLogin } from '../middleware/auth.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { nama, email, password } = req.body;
    if (!nama || !email || !password)
      return res.status(400).json({ pesan: 'Nama, email, dan password wajib diisi' });
    if (password.length < 6)
      return res.status(400).json({ pesan: 'Password minimal 6 karakter' });

    const hash = await bcrypt.hash(password, 10);
    // role selalu 'pelanggan'; admin dibuat manual lewat database
    const { rows } = await db.query(
      `INSERT INTO users (nama, email, password, role)
       VALUES ($1, $2, $3, 'pelanggan')
       RETURNING id, nama, email, role`,
      [nama, email, hash]
    );
    const user = rows[0];
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ pesan: 'Email sudah terdaftar' });
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ pesan: 'Email dan password wajib diisi' });

    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ pesan: 'Email atau password salah' });

    res.json({
      token: signToken(user),
      user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  }
});

// GET /api/auth/me
router.get('/me', requireLogin, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, nama, email, role FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ pesan: 'User tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ pesan: 'Terjadi kesalahan server' });
  }
});

export default router;