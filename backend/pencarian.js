// Simpan sebagai: server/pencarian.js
//
// FUNGSI PENCARIAN BERSAMA
// Dipakai oleh dua tempat supaya hasilnya selalu konsisten:
//   1. routes/katalog.js  -> GET /api/books      (katalog di website)
//   2. routes/chat.js     -> POST /api/chat      (chatbot Boki)
import { pool } from "./db.js";

// Urutan yang BOLEH dipakai. Nilai dari pengguna tidak pernah ditempel
// langsung ke SQL (aman dari SQL injection).
const URUTAN = {
  terbaru: "b.created_at DESC, b.id DESC",
  termurah: "b.harga ASC, b.id ASC",
  termahal: "b.harga DESC, b.id ASC",
  judul: "b.judul ASC, b.id ASC",
  acak: "RANDOM()",
};

// Kolom yang boleh dicari
const KOLOM = {
  judul: "b.judul",
  penulis: "b.penulis",
  kategori: "c.nama_kategori",
  deskripsi: "b.deskripsi",
};

// Tanda % dan _ punya arti khusus di ILIKE, jadi diberi garis miring terbalik
const amankanLike = (teks) => teks.replace(/[\\%_]/g, "\\$&");

/**
 * Cari buku di database.
 *
 * kata            teks pencarian, dipecah per kata ("tere liye" -> "tere", "liye")
 * cocok           "semua"     = setiap kata harus ketemu (default)
 *                 "salah-satu" = cukup salah satu kata; yang cocok paling banyak di atas
 * cariDi          kolom yang dicari: judul, penulis, kategori, deskripsi
 * kategori        id satu kategori (0 = semua)
 * daftarKategori  beberapa id kategori sekaligus, mis. [19, 21]
 * tahun           tahun terbit (0 = semua)
 * urut            terbaru | termurah | termahal | judul | acak
 * batas           jumlah maksimal hasil (0 = tanpa batas)
 */
export async function cariBuku({
  kata = "",
  cocok = "semua",
  cariDi = ["judul", "penulis"],
  kategori = 0,
  daftarKategori = [],
  tahun = 0,
  urut = "terbaru",
  batas = 0,
} = {}) {
  const parameter = [];
  const tambah = (nilai) => {
    parameter.push(nilai);
    return `$${parameter.length}`;
  };

  // 1. Syarat kata kunci: tiap kata dicari di semua kolom yang dipilih
  const kolom = cariDi.filter((k) => KOLOM[k]);
  const kataKunci = String(kata).toLowerCase().split(/\s+/).filter(Boolean);
  const syaratKata = kataKunci.map((k) => {
    const p = tambah(`%${amankanLike(k)}%`);
    return "(" + kolom.map((k2) => `${KOLOM[k2]} ILIKE ${p}`).join(" OR ") + ")";
  });

  const syarat = [];
  if (syaratKata.length > 0) {
    syarat.push(
      cocok === "salah-satu" ? "(" + syaratKata.join(" OR ") + ")" : syaratKata.join(" AND ")
    );
  }

  // 2. Filter kategori dan tahun
  if (kategori) syarat.push(`b.kategori_id = ${tambah(kategori)}::int`);
  if (daftarKategori.length > 0) syarat.push(`b.kategori_id = ANY(${tambah(daftarKategori)}::int[])`);
  if (tahun) syarat.push(`b.tahun_terbit = ${tambah(tahun)}::int`);

  // 3. Urutan. Pada mode "salah-satu", buku yang cocok dengan lebih banyak kata diutamakan.
  let urutan = URUTAN[urut] || URUTAN.terbaru;
  if (cocok === "salah-satu" && syaratKata.length > 0) {
    const skor = syaratKata.map((s) => `COALESCE(${s}::int, 0)`).join(" + ");
    urutan = `(${skor}) DESC, ${urutan}`;
  }

  const sql =
    "SELECT b.* FROM books b JOIN categories c ON c.id = b.kategori_id" +
    (syarat.length > 0 ? ` WHERE ${syarat.join(" AND ")}` : "") +
    ` ORDER BY ${urutan}` +
    (Number.isFinite(batas) && batas > 0 ? ` LIMIT ${Math.floor(batas)}` : "");

  const { rows } = await pool.query(sql, parameter);
  return rows;
}