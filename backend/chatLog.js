// Mencatat percakapan chatbot ke tabel chat_sessions dan chat_messages.
import { pool } from "./db.js";

// Memakai sesi lama kalau nomornya ada di database, kalau tidak membuat sesi baru
async function siapkanSesi(idSession) {
  const id = Number(idSession);
  if (id > 0 && id < 1000000000) {
    const cek = await pool.query(
      "SELECT id_session FROM chat_sessions WHERE id_session = $1",
      [id]
    );
    if (cek.rows.length > 0) return id;
  }
  const baru = await pool.query(
    "INSERT INTO chat_sessions DEFAULT VALUES RETURNING id_session"
  );
  return baru.rows[0].id_session;
}

// Menyimpan satu pesan ke database (pengirim: "user" atau "bot")
async function simpanPesan(idSession, pengirim, isi, bukuIds = []) {
  await pool.query(
    "INSERT INTO chat_messages (id_session, pengirim, isi, buku_ids) VALUES ($1, $2, $3, $4)",
    [idSession, pengirim, isi, bukuIds]
  );
}

// Dipasang di depan endpoint POST /api/chat
export async function catatChat(req, res, next) {
  const pesan = (req.body.pesan || "").trim();
  if (pesan === "") return next();

  try {
    const idSession = await siapkanSesi(req.body.id_session);
    await simpanPesan(idSession, "user", pesan);

    // Sebelum jawaban dikirim ke pengguna, simpan juga balasan bot
    const jsonAsli = res.json.bind(res);
    res.json = (data) => {
      if (data.balasan) {
        const idBuku = (data.buku || []).map((b) => b.id);
        simpanPesan(idSession, "bot", data.balasan, idBuku).catch((err) =>
          console.log("Balasan bot tidak tercatat:", err.message)
        );
      }
      return jsonAsli({ ...data, id_session: idSession });
    };
  } catch (err) {
    // Kalau database bermasalah, chatbot tetap menjawab (hanya tidak tercatat)
    console.log("Chat tidak tercatat:", err.message);
  }
  next();
}

// Mengambil semua pesan dalam satu sesi
export async function ambilRiwayat(idSession) {
  const pesan = await pool.query(
    "SELECT id_pesan, pengirim, isi, buku_ids FROM chat_messages WHERE id_session = $1 ORDER BY id_pesan",
    [Number(idSession) || 0]
  );
  const semuaBuku = await pool.query("SELECT * FROM books");

  return pesan.rows.map((p) => ({
    id: p.id_pesan,
    dari: p.pengirim,
    teks: p.isi,
    buku: semuaBuku.rows.filter((b) => p.buku_ids.includes(b.id)),
  }));
}