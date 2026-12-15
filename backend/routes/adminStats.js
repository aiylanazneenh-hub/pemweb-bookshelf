import { Router } from "express";
import { pool } from "../db.js";
import { requireLogin, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET /api/admin/stats -> { success, data: { total_buku, total_user, total_ulasan } }
router.get("/stats", requireLogin, requireAdmin, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT (SELECT COUNT(*) FROM books)::int   AS total_buku,
            (SELECT COUNT(*) FROM users)::int   AS total_user,
            (SELECT COUNT(*) FROM reviews)::int AS total_ulasan`
  );
  res.json({ success: true, data: rows[0] });
});

export default router;
