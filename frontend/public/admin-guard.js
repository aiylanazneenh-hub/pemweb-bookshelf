(function () {
  
  document.documentElement.style.visibility = "hidden";

  function tolak(pesan, tujuan) {
    alert(pesan);
    window.location.replace(tujuan);
  }

  function hapusSesi() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  const token = localStorage.getItem("token");
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  // 1. Belum login -> ke beranda dengan modal login terbuka
  if (!token || !user) {
    return tolak("Silakan login terlebih dahulu.", "/?login=1");
  }

  // 2. Login tapi bukan admin -> ke beranda
  if (user.role !== "admin") {
    return tolak("Halaman ini hanya bisa dibuka oleh admin.", "/");
  }

  // 3. Verifikasi ke server supaya localStorage yang diubah-ubah tidak lolos
  fetch("/api/auth/me", { headers: { Authorization: "Bearer " + token } })
    .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
    .then((data) => {
      const asli = data.user || data;
      if (asli.role !== "admin") {
        hapusSesi();
        return tolak("Halaman ini hanya bisa dibuka oleh admin.", "/");
      }
      document.documentElement.style.visibility = "visible";
    })
    .catch((err) => {
      if (err === 401) {
        hapusSesi();
        return tolak("Sesi login berakhir. Silakan login lagi.", "/?login=1");
      }
      tolak("Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.", "/");
    });
})();