const TOKO = {
  nama: "BOOKSHELF",
  alamat: "Gg. Buntu, Kota Medan, Sumatera Utara",
  koordinat: "3.58994,98.68092", 
  telepon: "0812-3456-7890",
  jam: [
    ["Senin - Jumat", "09.00 - 20.00"],
    ["Sabtu - Minggu", "10.00 - 18.00"],
  ],
  embedSrc: "https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d248.87433471816783!2d98.68067979542285!3d3.5899159700155545!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zM8KwMzUnMjMuOCJOIDk4wrA0MCc1MS4zIkU!5e0!3m2!1sid!2sid!4v1797337628986!5m2!1sid!2sid",
};

const q = encodeURIComponent(TOKO.koordinat || `${TOKO.nama} ${TOKO.alamat}`);
const petaSrc = TOKO.embedSrc || `https://www.google.com/maps?q=${q}&output=embed`;
const linkBuka = `https://www.google.com/maps/search/?api=1&query=${q}`;
const linkArah = `https://www.google.com/maps/dir/?api=1&destination=${q}`;

export default function Lokasi() {
  return (
    <section id="lokasi" className="py-16 scroll-mt-20">
      <p className="text-amber-700 tracking-widest uppercase text-sm mb-3">
        Kunjungi kami
      </p>
      <h2 className="text-3xl md:text-4xl font-bold mb-8">Lokasi Toko</h2>

      <div className="grid md:grid-cols-5 gap-6">
        {/* Peta */}
        <div className="md:col-span-3 border-2 border-slate-900 shadow-[6px_6px_0_0_#0f172a] bg-white">
          <iframe
            title={`Peta lokasi ${TOKO.nama}`}
            src={petaSrc}
            className="w-full h-72 md:h-96 block"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        {/* Info toko */}
        <div className="md:col-span-2 border-2 border-slate-900 bg-white p-6 flex flex-col gap-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Alamat
            </h3>
            <p>{TOKO.alamat}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Jam buka
            </h3>
            <ul className="text-sm">
              {TOKO.jam.map(([hari, jam]) => (
                <li key={hari} className="flex justify-between gap-4">
                  <span>{hari}</span>
                  <span className="font-bold">{jam}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Telepon
            </h3>
            <p>{TOKO.telepon}</p>
          </div>

          <div className="flex flex-wrap gap-3 mt-auto">
            <a
              href={linkArah}
              target="_blank"
              rel="noopener noreferrer"
              className="border-2 border-slate-900 bg-slate-900 text-[#F6F1E4] px-4 py-2 text-sm font-bold hover:bg-amber-700 hover:border-amber-700 transition-colors"
            >
              Petunjuk arah
            </a>
            <a
              href={linkBuka}
              target="_blank"
              rel="noopener noreferrer"
              className="border-2 border-slate-900 bg-white px-4 py-2 text-sm font-bold hover:bg-amber-600 hover:text-white transition-colors"
            >
              Buka di Google Maps
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
