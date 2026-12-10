import { useCallback, useEffect, useMemo, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Katalog from "./components/Katalog";
import BookModal from "./components/BookModal";
import WishlistPanel from "./components/WishlistPanel";
import Footer from "./components/Footer";
import Chatbot from "./components/Chatbot";
import AuthModal from "./components/AuthModal";
import { AuthProvider, useAuth } from "./AuthContext";
import { useToast } from "./components/ui/Toast";
import { books as bukuAwal} from "./data/books";
import {
  NAMA_USER_SEMENTARA,
  USER_ID_SEMENTARA,
  ulasanAwal,
} from "./data/reviews";
import { rataRating } from "./utils";
import { getMyWishlist, addToWishlist, removeFromWishlist } from "./wishlistApi";
import { request } from "./api.js";

const filterAwal = { kata: "", kategori: 0, tahun: 0, urut: "terbaru" };

function sekarang() {
  const p = (n) => String(n).padStart(2, "0");
  const d = new Date();
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  );
}

function AppIsi() {
  const toast = useToast();
  const { user, openAuth } = useAuth();
  const userId = user ? String(user.id || user.email) : null;

  const [filter, setFilter] = useState(filterAwal);
  const [bukuDipilih, setBukuDipilih] = useState(null);
  const [books, setBooks] = useState(bukuAwal);

  const [wishlist, setWishlist] = useState([]);
  const [ulasan, setUlasan] = useState(ulasanAwal);
  const [panelBuka, setPanelBuka] = useState(false);

  const tutupModal = useCallback(() => setBukuDipilih(null), []);
  const tutupPanel = useCallback(() => setPanelBuka(false), []);

useEffect(() => {
  if (!userId) {
    setWishlist([]); // logout -> kosongkan tampilan, data di database tetap aman
    return;
  }
  let batal = false;
  getMyWishlist()
    .then((rows) => {
      if (batal) return;
      // GET /wishlist mengembalikan baris buku, jadi b.id adalah id bukunya
      setWishlist(
        rows.map((b) => ({ id_wishlist: b.id, user_id: userId, book_id: b.id }))
      );
    })
    .catch(() => {});
  return () => {
    batal = true;
  };
}, [userId]);

  useEffect(() => {
    if (!user) setWishlist([]);
  }, [user]);

  useEffect(() => {
    if (!user) setWishlist([]);
  }, [user]);

  // Catat ke book_views setiap modal buku dibuka   <- mulai dari sini
  useEffect(() => {
    if (!bukuDipilih) return;
    request("/book-views", {
      method: "POST",
      body: JSON.stringify({ book_id: bukuDipilih.id }),
    }).catch(() => {});
  }, [bukuDipilih?.id]);

  // Hanya wishlist milik user yang sedang login
  const wishlistUser = useMemo(
    () => (userId ? wishlist.filter((w) => w.user_id === userId) : []),
    [wishlist, userId]
  );

  const bukuWishlist = useMemo(
    () =>
      wishlistUser
        .map((w) => books.find((b) => b.id === w.book_id))
        .filter(Boolean),
    [wishlistUser, books]
  );

  const ringkasanUlasan = useMemo(() => {
    const hasil = {};
    for (const b of books) {
      const milikBuku = ulasan.filter((u) => u.book_id === b.id);
      hasil[b.id] = { rata: rataRating(milikBuku), jumlah: milikBuku.length };
    }
    return hasil;
  }, [ulasan, books]);

const tambahWishlist = async (book) => {
  if (!user) {
    toast("Login dulu untuk menambah buku ke Daftar Pilihan", "info");
    openAuth("login");
    return;
  }
  if (wishlistUser.some((w) => w.book_id === book.id)) {
    toast("Buku ini sudah ada di Daftar Pilihan", "info");
    return;
  }
  const item = { id_wishlist: Date.now(), user_id: userId, book_id: book.id };
  setWishlist((daftar) => [...daftar, item]);
  try {
    await addToWishlist(book.id);
    toast(`"${book.judul}" ditambahkan ke Daftar Pilihan`, "sukses");
  } catch (err) {
    setWishlist((daftar) => daftar.filter((w) => w.id_wishlist !== item.id_wishlist));
    toast(err.message || "Gagal menyimpan ke Daftar Pilihan", "info");
  }
};

const hapusWishlist = async (book) => {
  const sebelum = wishlist;
  setWishlist((daftar) =>
    daftar.filter((w) => !(w.book_id === book.id && w.user_id === userId))
  );
  try {
    await removeFromWishlist(book.id);
    toast(`"${book.judul}" dihapus dari Daftar Pilihan`, "info");
  } catch (err) {
    setWishlist(sebelum);
    toast(err.message || "Gagal menghapus dari Daftar Pilihan", "info");
  }
};

  // Dipakai panel samping dan profil: tutup panel, lalu buka detail buku
  const bukaDetailDariPilihan = (b) => {
    setPanelBuka(false);
    setBukuDipilih(b);
  };

  const kirimUlasan = ({ book_id, rating, komentar }) => {
    setUlasan((daftar) => [
      ...daftar,
      {
        id_review: Math.max(0, ...daftar.map((u) => u.id_review)) + 1,
        user_id: USER_ID_SEMENTARA,
        nama: NAMA_USER_SEMENTARA,
        book_id,
        rating,
        komentar,
        created_at: sekarang(),
      },
    ]);
    toast("Ulasan berhasil dikirim", "sukses");
  };

  return (
    <>
      <Navbar
        jumlahPilihan={wishlistUser.length}
        onBukaPilihan={() => setPanelBuka(true)}
        wishlist={bukuWishlist}
        onHapus={hapusWishlist}
        onDetail={bukaDetailDariPilihan}
      />

      <main className="max-w-6xl mx-auto px-5">
        <Hero />
        <Katalog
          filter={filter}
          setFilter={setFilter}
          onReset={() => setFilter(filterAwal)}
          onDetail={setBukuDipilih}
          ringkasanUlasan={ringkasanUlasan}
          books = {books}
        />
      </main>

      <Footer />

      <Chatbot onDetail={setBukuDipilih} />

      {bukuDipilih && (
        <BookModal
          book={bukuDipilih}
          onClose={tutupModal}
          sudahDipilih={wishlistUser.some((w) => w.book_id === bukuDipilih.id)}
          onTambahPilihan={tambahWishlist}
          ulasan={ulasan.filter((u) => u.book_id === bukuDipilih.id)}
          onKirimUlasan={kirimUlasan}
        />
      )}

      {panelBuka && (
        <WishlistPanel
          buku={bukuWishlist}
          onClose={tutupPanel}
          onHapus={hapusWishlist}
          onDetail={bukaDetailDariPilihan}
        />
      )}

      <AuthModal />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppIsi />
    </AuthProvider>
  );
}