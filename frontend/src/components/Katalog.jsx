import { useEffect, useRef, useState } from "react";
import { ambilBuku, ambilKategori, catatPencarian } from "../apiKatalog";
import BookCard from "./BookCard";

const judulUrutan = {
  terbaru: "Terbaru",
  termurah: "Harga termurah",
  termahal: "Harga termahal",
  judul: "Judul A-Z",
};

const inputClass = "border-2 border-slate-900 bg-white px-3 py-3";

export default function Katalog({ filter, setFilter, onReset, onDetail }) {
  const { kata, kategori, tahun, urut } = filter;

  const [hasil, setHasil] = useState([]); // buku yang ditampilkan
  const [jumlahSemua, setJumlahSemua] = useState(0); // total semua buku di database
  const [daftarTahun, setDaftarTahun] = useState([]); // pilihan tahun untuk dropdown
  const [daftarKategori, setDaftarKategori] = useState([]); // kategori untuk sidebar
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState("");
  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan
  const terakhirDicatat = useRef(""); // kata kunci terakhir yang sudah dicatat

  // Kategori untuk sidebar: GET /api/categories
  useEffect(() => {
    const kontrol = new AbortController();
    ambilKategori(kontrol.signal)
      .then((res) => setDaftarKategori(res.data))
      .catch((err) => {
        if (err.name !== "AbortError") setGalat(err.message);
      });
    return () => kontrol.abort();
  }, [percobaan]);

  // Buku: GET /api/books. Diambil ulang setiap filter berubah.
  // Ditunda 300 ms supaya tidak memanggil server di setiap ketikan,
  // dan permintaan lama dibatalkan kalau filter sudah berubah lagi.
  useEffect(() => {
    const kontrol = new AbortController();
    setMemuat(true);

    const tunda = setTimeout(() => {
      ambilBuku({ kata, kategori, tahun, urut }, kontrol.signal)
        .then((res) => {
          setHasil(res.data);
          setJumlahSemua(res.meta.total_semua);
          setDaftarTahun(res.meta.daftar_tahun);
          setGalat("");
          setMemuat(false);
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          setGalat(err.message);
          setMemuat(false);
        });
    }, 300);

    return () => {
      clearTimeout(tunda);
      kontrol.abort();
    };
  }, [kata, kategori, tahun, urut, percobaan]);

  // Catat kata kunci ke tabel search_logs setelah pengguna berhenti mengetik 1 detik.
  // Kata yang sama berturut-turut tidak dicatat dua kali.
  useEffect(() => {
    const k = kata.trim().toLowerCase();
    if (k.length < 3 || k === terakhirDicatat.current) return;

    const tunda = setTimeout(() => {
      terakhirDicatat.current = k;
      catatPencarian(k).catch(() => {}); // kalau gagal dicatat, tampilan tidak terganggu
    }, 1000);

    return () => clearTimeout(tunda);
  }, [kata]);

  const ubah = (kunci, nilai) => setFilter({ ...filter, [kunci]: nilai });

  return (
    <section id="koleksi" className="py-12 grid gap-8 md:grid-cols-[220px_1fr]">
      {/* Sidebar kategori */}
      <aside>
        <h2 className="text-xl font-bold mb-3">Kategori</h2>
        <ul>
          {[{ id: 0, nama_kategori: "Semua" }, ...daftarKategori].map((c) => (
            <li key={c.id} className="border-b border-amber-200">
              <button
                onClick={() => ubah("kategori", c.id)}
                className={`w-full text-left py-3 ${
                  kategori === c.id ? "font-bold border-l-4 border-amber-600 pl-3" : "pl-4"
                }`}
              >
                {c.nama_kategori}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div>
        <h2 className="text-xl font-bold mb-4">Koleksi Buku</h2>

        <div className="grid gap-3 sm:grid-cols-3 mb-3">
          <input
            type="text"
            value={kata}
            onChange={(e) => ubah("kata", e.target.value)}
            placeholder="Cari judul atau penulis"
            className={`sm:col-span-3 ${inputClass} px-4`}
          />

          <select
            value={tahun}
            onChange={(e) => ubah("tahun", Number(e.target.value))}
            className={inputClass}
          >
            <option value={0}>Semua tahun</option>
            {daftarTahun.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select value={urut} onChange={(e) => ubah("urut", e.target.value)} className={inputClass}>
            {Object.entries(judulUrutan).map(([nilai, label]) => (
              <option key={nilai} value={nilai}>
                {label}
              </option>
            ))}
          </select>

          <button
            onClick={onReset}
            className="border-2 border-slate-900 px-3 py-3 font-bold hover:bg-slate-900 hover:text-[#F6F1E4]"
          >
            Reset filter
          </button>
        </div>

        <p className="text-sm text-slate-600 mb-6">
          {memuat ? "Memuat buku..." : `Menampilkan ${hasil.length} dari ${jumlahSemua} buku`}
        </p>

        {galat ? (
          <div className="text-center py-16">
            <p className="text-red-800 mb-4">{galat}</p>
            <button
              onClick={() => {
                setGalat("");
                setPercobaan((n) => n + 1);
              }}
              className="border-2 border-slate-900 px-4 py-2 font-bold hover:bg-slate-900 hover:text-[#F6F1E4]"
            >
              Coba lagi
            </button>
          </div>
        ) : hasil.length > 0 ? (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-7 gap-y-10 ${
              memuat ? "opacity-60" : ""
            }`}
          >
            {hasil.map((b) => (
              <BookCard key={b.id} book={b} onDetail={onDetail} />
            ))}
          </div>
        ) : (
          !memuat && (
            <p className="text-center text-slate-600 py-16">
              Buku tidak ditemukan. Ubah kata kunci atau reset filter.
            </p>
          )
        )}
      </div>
    </section>
  );
}