// src/reviewsApi.js
import { request } from "./api.js";

// { [book_id]: { rata, jumlah } } untuk semua buku (kartu katalog)
export async function getRingkasanUlasan() {
  const res = await request("/reviews/ringkasan");
  return res.data || {};
}

// Daftar ulasan satu buku
export async function getUlasanBuku(bookId) {
  const res = await request(`/books/${bookId}/reviews`);
  return { ulasan: res.data || [], meta: res.meta };
}

// Kirim ulasan baru (wajib login; user_id diambil server dari token)
export async function kirimUlasanBuku(bookId, { rating, komentar }) {
  const res = await request(`/books/${bookId}/reviews`, {
    method: "POST",
    body: JSON.stringify({ rating, komentar }),
  });
  return { ulasan: res.data, meta: res.meta };
}
