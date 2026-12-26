globalThis.W = {
  timeline: [
    "Timeline",
    "ListChecks",
    "Tugas",
    "Tenggat:date",
    "Prioritas:Tinggi,Sedang,Rendah",
    "Status:Belum,Proses,Selesai",
  ],
  vendor: [
    "Vendor",
    "Store",
    "Nama vendor",
    "Layanan",
    "Kontak?",
    "Nilai kontrak:money",
    "Status:Survei,Booking,Lunas",
  ],
  budget: ["Anggaran", "Wallet", "Kategori", "Alokasi:money"],
  gift: [
    "Hantaran",
    "Gift",
    "Barang",
    "Jumlah:count",
    "Estimasi:money",
    "Status:Dicari,Dibeli,Dikemas",
  ],
  docs: [
    "Dokumen KUA",
    "Files",
    "Nama dokumen",
    "Pihak:CPP,CPW,Bersama",
    "Status:Belum,Proses,Lengkap",
  ],
  guest: [
    "Daftar Tamu",
    "Users",
    "Nama tamu",
    "Pihak:CPP,CPW",
    "Jumlah:count",
    "RSVP:Menunggu,Hadir,Tidak hadir",
    "Kontak?",
  ],
  tx: [
    "Transaksi",
    "Receipt",
    "Keterangan",
    "Tanggal:date",
    "Jenis:Pengeluaran,Tabungan",
    "Kategori:category",
    "Nominal:money",
  ],
  profile: [
    "Pengaturan",
    "Settings",
    "Nama pasangan",
    "Tanggal:date",
    "Jam:time",
    "Zona:WIB,WITA,WIT",
    "Lokasi?",
  ],
};
globalThis.validPlan = function (d) {
  if (!d || Object.keys(d).length !== Object.keys(W).length) return false;
  let ids = new Set();
  for (const [k, fields] of Object.entries(W)) {
    if (
      !Array.isArray(d[k]) ||
      d[k].length > 5000 ||
      (k === "profile" && d[k].length !== 1)
    )
      return false;
    for (const r of d[k]) {
      if (
        !Array.isArray(r) ||
        r.length !== fields.length - 1 ||
        typeof r[0] !== "string" ||
        !/^[\w-]{1,64}$/.test(r[0]) ||
        ids.has(r[0])
      )
        return false;
      ids.add(r[0]);
      for (let i = 1; i < r.length; i++) {
        const [name, t = "text"] = fields[i + 1].split(":"),
          v = r[i];
        if (
          typeof v !== "string" ||
          v.length > 120 ||
          (!v.trim() && !name.endsWith("?"))
        )
          return false;
        if (t.includes(",") && !t.split(",").includes(v)) return false;
        if (
          (t === "money" && !/^\d{1,12}$/.test(v)) ||
          (t === "count" && !/^[1-9]\d{0,3}$/.test(v))
        )
          return false;
        if (t === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return false;
        if (
          t === "date" &&
          (!/^\d{4}-\d\d-\d\d$/.test(v) ||
            isNaN(Date.parse(v)) ||
            new Date(v).toISOString().slice(0, 10) !== v)
        )
          return false;
      }
    }
  }
  return d.tx.every((r) =>
    r[3] === "Tabungan" ? r[4] === "-" : d.budget.some((b) => b[0] === r[4]),
  );
};
