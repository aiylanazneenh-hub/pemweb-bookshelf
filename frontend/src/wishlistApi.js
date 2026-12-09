// src/wishlistApi.js
import { request } from "./api.js";
import { getToken } from "./authApi.js";

export async function getMyWishlist() {
  if (!getToken()) return [];
  return request("/wishlist");
}

export async function addToWishlist(bookId) {
  try {
    await request("/wishlist", {
      method: "POST",
      body: JSON.stringify({ book_id: bookId }),
    });
    return true;
  } catch (err) {
    if (err.status === 409) return true; // sudah ada, anggap aman
    throw err;
  }
}

export async function removeFromWishlist(bookId) {
  await request(`/wishlist/${bookId}`, { method: "DELETE" });
  return true;
}