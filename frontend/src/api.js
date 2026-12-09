const BASE = import.meta.env.VITE_API_URL || "/api";

export async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // respons bukan JSON
  }

  if (!res.ok) {
    const err = new Error(data?.pesan || `Permintaan gagal (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const kirimPesanChat = (pesan, id_session) =>
  request("/chat", { method: "POST", body: JSON.stringify({ pesan, id_session }) });

export const ambilRiwayatChat = (id_session) => request(`/chat/riwayat/${id_session}`);

export const ambilBuku = () => request("/books?sort=terbaru");