// Simpan sebagai: src/apiKatalog.js
// Fungsi pemanggil API untuk katalog (bagian Orang 2).
// Dipisah dari api.js (milik Orang 1) supaya tidak bentrok saat push.
// Alamat dasarnya sama dengan api.js, diambil dari VITE_API_URL di file .env.
const BASE = import.meta.env.VITE_API_URL || "/api";

async function ambil(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err; // permintaan dibatalkan sendiri, bukan error
    throw new Error("Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // respons bukan JSON
  }

  if (!res.ok) {
    throw new Error(data?.pesan || `Permintaan gagal (${res.status})`);
  }
  return data;
}

// GET /api/books?q=&kategori=&tahun=&sort=
export function ambilBuku({ kata = "", kategori = 0, tahun = 0, urut = "terbaru" }, signal) {
  const params = new URLSearchParams();
  if (kata.trim()) params.set("q", kata.trim());
  if (kategori) params.set("kategori", kategori);
  if (tahun) params.set("tahun", tahun);
  params.set("sort", urut);
  return ambil(`/books?${params}`, { signal });
}

// GET /api/categories
export const ambilKategori = (signal) => ambil("/categories", { signal });

// POST /api/search-logs  -> mencatat kata kunci ke tabel search_logs
export const catatPencarian = (keyword) =>
  ambil("/search-logs", { method: "POST", body: JSON.stringify({ keyword }) });