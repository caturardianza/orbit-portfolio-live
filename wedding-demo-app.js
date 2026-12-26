const $ = (s) => document.querySelector(s),
  root = $("#root"),
  dialog = $("dialog"),
  A = WeddingAutomation,
  ic = (n) => icons[n],
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  rp = (n) => "Rp " + Number(n).toLocaleString("id-ID"),
  date = (s) =>
    new Date(s + "T12:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  sum = (a, i) => a.reduce((n, r) => n + Number(r[i]), 0),
  pct = (a, b) => (b ? Math.round((a / b) * 100) : 0),
  uid = () => crypto.randomUUID(),
  today = (days = 0) =>
    new Date(Date.now() + days * 864e5 + 7 * 36e5).toISOString().slice(0, 10);
let data,
  user,
  version = -1,
  page = "home",
  busy = false,
  timer,
  filter = "",
  query = "",
  editor = "";
function empty() {
  return Object.fromEntries(Object.keys(W).map((k) => [k, []]));
}
// Visual status vocabulary shared by both planner entry points.
const statusTone = Object.freeze({
  "Tinggi":"rose","Sedang":"amber","Rendah":"sky",
  "Belum":"slate","Proses":"amber","Selesai":"green",
  "Survei":"slate","Booking":"sky","Lunas":"green",
  "Dicari":"slate","Dibeli":"lavender","Dikemas":"green",
  "Lengkap":"green","Menunggu":"amber","Hadir":"green","Tidak hadir":"rose",
  "Pengeluaran":"rose","Tabungan":"green","CPP":"sky","CPW":"lavender","Bersama":"green"
});
function statusBadge(value){
  const tone=Object.hasOwn(statusTone,value)?statusTone[value]:"slate";
  return '<span class="status-badge tone-'+tone+'"><i aria-hidden="true"></i>'+esc(value)+'</span>';
}
function toast(s) {
  clearTimeout(timer);
  $("output").textContent = s;
  $("output").hidden = false;
  timer = setTimeout(() => ($("output").hidden = true), 4500);
}
const brand = '<div class="brand"><img src="wedding-ap.png" alt="AP"><div><strong>Ardianz Project</strong><small>WEDDING PLANNER</small></div></div>';
async function save(d) {
  if (busy) return;
  busy = true;
  try {
    if (!validPlan(d)) throw Error("Data tidak valid. Periksa kembali isian.");
    data = d;
    version++;
    editor = user;
    dialog.close();
    render();
    toast("Perubahan simulasi diterapkan sementara.");
  } catch (e) {
    toast(e.message);
    if (dialog.open && $("#error")) $("#error").textContent = e.message;
  } finally {
    busy = false;
  }
}
const nav = { home: ["Dashboard", "LayoutDashboard"], ...W };
function go(k) {
  page = k;
  filter = query = "";
  render();
  window.scrollTo(0, 0);
}
function render() {
  const [, names, day, hour, zone, place] = data.profile[0];
  root.innerHTML =
    "<aside>" +
    brand +
    '<div class="count"><em>' +
    esc(names) +
    '</em><small>MENUJU HARI BAHAGIA</small><div id="clock"></div><span>' +
    date(day) +
    "</span></div><small>RUANG BERSAMA</small>" +
    Object.entries(nav)
      .map(
        ([k, [name, icon]]) =>
          '<button class="nav ' +
          (page === k ? "active" : "") +
          '" data-page="' +
          k +
          '">' +
          ic(icon) +
          name +
          "</button>",
      )
      .join("") +
    '<hr><button class="nav" data-action="exit">' +
    ic("LogOut") +
    "Kembali ke portofolio" +
    '</button></aside><div id="shade" data-action="menu"></div><main><header><button class="mobile" aria-label="Menu" data-action="menu">' +
    ic("Menu") +
    "</button><div><small>" +
    ("ARDIANZ PROJECT / " + nav[page][0].toUpperCase()) +
    "</small><h1>" +
    (page === "home" ? "Halo, " + esc(names) + "!" : nav[page][0]) +
    '</h1></div><button class="event" data-action="profile">' +
    ic("CalendarDays") +
    date(day) +
    ic("Pencil") +
    '</button></header><div id="body"></div><footer>' +
    "Data ilustrasi · Perubahan sementara" +
    "</footer></main>";
  clock();
  if (page === "home") dashboard();
  else if (page === "profile")
    $("#body").innerHTML =
      "<article><h2>" +
      esc(names) +
      "</h2><p>" +
      date(day) +
      " · " +
      hour +
      " " +
      zone +
      " · " +
      esc(place) +
      '</p><button class="primary" data-action="profile">Ubah acara</button></article>'+settingsPanel();
  else list();
}
function clock() {
  if (!$("#clock") || !data?.profile.length) return;
  const [, n, d, t, z] = data.profile[0],
    s = Math.floor(
      (Date.parse(
        d + "T" + t + ":00+0" + { WIB: 7, WITA: 8, WIT: 9 }[z] + ":00",
      ) -
        Date.now()) /
        1000,
    );
  $("#clock").innerHTML =
    s <= 0
      ? "Selamat menempuh hidup baru!"
      : [
          Math.floor(s / 86400),
          Math.floor(s / 3600) % 24,
          Math.floor(s / 60) % 60,
          s % 60,
        ]
          .map(
            (v, i) =>
              "<div>" +
              String(v).padStart(2, "0") +
              "<small>" +
              ["Hari", "Jam", "Menit", "Detik"][i] +
              "</small></div>",
          )
          .join("");
}
const spent = (id) =>
  sum(
    data.tx.filter((t) => t[3] === "Pengeluaran" && (!id || id === t[4])),
    5,
  );
function dashboard() {
  const { timeline: a, guest: g, docs, budget: b, tx } = data,
    total = sum(b, 2),
    paid = spent(),
    income = sum(
      tx.filter((t) => t[3] === "Tabungan"),
      5,
    ),
    done = a.filter((r) => r[4] === "Selesai").length,
    cpp = sum(
      g.filter((r) => r[2] === "CPP"),
      3,
    ),
    cpw = sum(
      g.filter((r) => r[2] === "CPW"),
      3,
    ),
    guests = cpp + cpw,
    attend = sum(
      g.filter((r) => r[4] === "Hadir"),
      3,
    );
  function metric(k, l, v, sub) {
    return (
      '<button class="card metric" data-page="' +
      k +
      '"><span>' +
      l +
      ic(nav[k][1]) +
      "</span><strong>" +
      v +
      "</strong><small>" +
      sub +
      "</small></button>"
    );
  }
  function progress(k, l, x, y) {
    return (
      '<button class="card progress" data-page="' +
      k +
      '">' +
      l +
      "<b>" +
      pct(x, y) +
      '%</b><progress max="' +
      (y || 1) +
      '" value="' +
      x +
      '"></progress><small>' +
      x +
      " dari " +
      y +
      " " +
      (k === "docs" ? "dokumen lengkap" : "tugas selesai") +
      "</small></button>"
    );
  }
  function title(k, l) {
    return (
      '<div class="row"><h2>' +
      l +
      '</h2><button data-page="' +
      k +
      '">Lihat semua ' +
      ic("ArrowUpRight") +
      "</button></div>"
    );
  }
  const bars = b
      .slice()
      .sort((x, y) => y[2] - x[2])
      .slice(0, 5),
    max = Math.max(1, ...bars.flatMap((x) => [+x[2], spent(x[0])]));
  $("#body").innerHTML =
    quickPanel() + '<div class="metrics">' +
    metric("budget", "Total anggaran", rp(total), b.length + " kategori") +
    metric(
      "tx",
      "Pengeluaran",
      rp(paid),
      paid > total ? "Melebihi anggaran" : pct(paid, total) + "% dari anggaran",
    ) +
    metric("tx", "Saldo tabungan", rp(income - paid), "Setoran " + rp(income)) +
    metric(
      "guest",
      "Konfirmasi hadir",
      attend + " orang",
      "Dari " + guests + " tamu",
    ) +
    '</div><div class="pair">' +
    progress("timeline", "Progres persiapan", done, a.length) +
    progress(
      "docs",
      "Dokumen KUA",
      docs.filter((r) => r[3] === "Lengkap").length,
      docs.length,
    ) +
    '</div><div class="charts"><article>' +
    title("budget", "Anggaran & realisasi") +
    '<div class="legend"><i></i>Anggaran <i></i>Terbayar</div><div class="bars">' +
    (bars
      .map(
        (r) =>
          '<div title="' +
          esc(r[1]) +
          '"><span>' +
          rp(+r[2]) +
          " / " +
          rp(spent(r[0])) +
          '</span><div><i style="height:' +
          (r[2] * 100) / max +
          '%"></i><i style="height:' +
          (spent(r[0]) * 100) / max +
          '%"></i></div><small>' +
          esc(r[1]) +
          "</small></div>",
      )
      .join("") ||
      '<button data-page="budget">+ Susun anggaran pertama</button>') +
    "</div><small>Hingga 5 kategori terbesar · Rupiah</small></article><article>" +
    title("guest", "Komposisi tamu") +
    '<div class="ring" style="--share:' +
    (guests ? (cpp * 100) / guests : 0) +
    "%;" +
    (guests ? "" : "background:#efe9e4") +
    '"><div>' +
    guests +
    '<small>Tamu</small></div></div><div class="legend center"><i></i>CPP · ' +
    cpp +
    " <i></i>CPW · " +
    cpw +
    "</div></article></div><article>" +
    title("timeline", "Tenggat terdekat") +
    a
      .filter((r) => r[4] !== "Selesai")
      .sort((x, y) => x[2].localeCompare(y[2]))
      .slice(0, 5)
      .map(
        (r) =>
          '<div class="task"><button class="action-icon action-complete" title="Tandai selesai" data-check="' +
          r[0] +
          '" aria-label="Tandai selesai">' +
          ic("CircleCheck") +
          '</button><button data-edit="' +
          r[0] +
          '">' +
          esc(r[1]) +
          "<small>" +
          (r[2] < today() ? "Terlambat · " : "") +
          date(r[2]) +
          '</small></button>' + statusBadge(r[3]) + "</div>",
      )
      .join("") +
    '<button class="add action-create-ghost" data-action="task">+ Tambah tugas</button></article>';
}
const hints = {
  timeline: "Urut berdasarkan tenggat terdekat.",
  docs: "Daftar pribadi. Konfirmasi persyaratan dengan KUA tujuan. CPP = calon pengantin pria, CPW = calon pengantin wanita.",
  vendor:
    "Catat pembayaran vendor di Transaksi. Nilai kontrak hanya sebagai acuan.",
  gift: "Estimasi per baris, termasuk seluruh jumlah barang. Catat pembelian di Transaksi.",
  budget: "Realisasi dihitung dari transaksi pengeluaran per kategori.",
  tx: "Setoran tabungan menambah saldo. Pengeluaran mengurangi saldo dan mengisi realisasi anggaran.",
  guest:
    "Jumlah mencakup semua orang dalam satu undangan. CPP = calon pengantin pria, CPW = calon pengantin wanita.",
};
const fields = (k) => W[k].slice(2),
  cat = (id) => data.budget.find((r) => r[0] === id)?.[1] || "-";
function list() {
  const status = fields(page).findLastIndex((f) => f.includes(","));
  const choices =
    status < 0 ? [] : fields(page)[status].split(":")[1].split(",");
  $("#body").innerHTML =
    "<article><p>" +
    hints[page] +
    '</p>' + moduleAutomation(page) + '<div class="tools"><input id="find" aria-label="Cari" type="search" placeholder="Cari…" value="' +
    esc(query) +
    '">' +
    (choices.length
      ? '<select aria-label="Filter" id="filter"><option value="">Semua</option>' +
        choices
          .map(
            (s) =>
              "<option " +
              (filter === s ? "selected" : "") +
              ">" +
              s +
              "</option>",
          )
          .join("") +
        "</select>"
      : "") +
    '<button class="secondary action-export" data-action="csv">' +
    ic("Download") +
    ' CSV</button><button class="primary action-create" data-action="new">' +
    ic("Plus") +
    ' Tambah</button></div><div id="table"></div></article>';
  $("#find").oninput = (e) => {
    query = e.target.value;
    rows();
  };
  if ($("#filter"))
    $("#filter").onchange = (e) => {
      filter = e.target.value;
      rows();
    };
  rows();
}
function rows() {
  let f = fields(page),
    idx = f.findLastIndex((s) => s.includes(",")) + 1;
  const selected = data[page].filter(
    (r) =>
      (!filter || r[idx] === filter) &&
      r
        .slice(1)
        .map((v, i) => (f[i].endsWith(":category") ? cat(v) : v))
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  if (["timeline", "tx"].includes(page))
    selected.sort(
      (a, b) => a[2].localeCompare(b[2]) * (page === "tx" ? -1 : 1),
    );
  let labels = f.map((s) => s.split(":")[0].replace("?", ""));
  if (page === "budget") labels.push("Terbayar", "Sisa");
  const lines = selected.map((r) => {
    const cells = r
      .slice(1)
      .map((v, i) => (f[i].endsWith(":category") ? cat(v) : v));
    if (page === "budget") cells.push(spent(r[0]), r[2] - spent(r[0]));
    return cells;
  });
  $("#table").innerHTML =
    "<p>" +
    selected.length +
    " baris" +
    (page === "guest"
      ? " · " + sum(selected, 3) + " orang"
      : page === "budget"
        ? " · " + rp(sum(selected, 2))
        : page === "gift"
          ? " · " + rp(sum(selected, 3))
          : "") +
    '</p><div class="scroll"><table><thead><tr>' +
    labels.map((s) => "<th>" + s + "</th>").join("") +
    "<th>Aksi</th></tr></thead><tbody>" +
    lines
      .map(
        (cells, j) =>
          "<tr>" +
          cells
            .map(
              (v, i) =>
                '<td data-label="' +
                labels[i] +
                '">' +
                (i >= f.length || f[i].endsWith(":money")
                  ? rp(+v)
                  : f[i].endsWith(":date")
                    ? date(v)
                    : ["Prioritas","Status","RSVP","Jenis","Pihak"].includes(labels[i])
                      ? statusBadge(v)
                      : esc(v || "–")) +
                "</td>",
            )
            .join("") +
          '<td class="row-actions"><button class="action-icon action-edit" aria-label="Edit" title="Edit data" data-edit="' +
          selected[j][0] +
          '">' +
          ic("Pencil") +
          '</button><button class="action-icon action-delete" aria-label="Hapus" title="Hapus data" data-delete="' +
          selected[j][0] +
          '">' +
          ic("Trash2") +
          "</button></td></tr>",
      )
      .join("") +
    "</tbody></table></div>" +
    (!lines.length ? '<p class="blank">Belum ada data yang cocok.</p>' : "");
  $("[data-action=csv]").onclick = () => {
    let csv = [labels, ...lines]
      .map((a) =>
        a
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^([\s]*[=+@-])/, "'$1")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv" }),
    );
    link.download = page + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  };
}
function modal(title, html, label, fn) {
  dialog.innerHTML =
    '<form><div class="row"><h2>' +
    title +
    '</h2><button type="button" data-action="close" aria-label="Tutup">' +
    ic("X") +
    "</button></div>" +
    html +
    '<p id="error" role="alert"></p><button class="primary'+(label.toLowerCase().startsWith("hapus")?' danger-confirm':'')+'">' +
    label +
    "</button></form>";
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    fn(e.target);
  };
  dialog.showModal();
}
function edit(k, id, prefill, hint="") {
  if(dialog.open)dialog.close();
  const r = data[k].find((x) => x[0] === id) || (prefill ? ["",...prefill] : []);
  const content = fields(k)
    .map((s, i) => {
      const [label, t = "text"] = s.split(":"),
        v =
          r[i + 1] ??
          (t === "date"
            ? today(k === "profile" ? 180 : 0)
            : t === "time"
              ? "09:00"
              : t === "count"
                ? "1"
                : k === "tx" && i === 2 && !data.budget.length
                  ? "Tabungan"
                  : "");
      const opts =
        t === "category"
          ? data.budget.map((a) => [a[0], a[1]])
          : t.includes(",")
            ? t.split(",").map((a) => [a, a])
            : null;
      const attr =
        ' name="f' + i + '" ' + (label.endsWith("?") ? "" : "required");
      return (
        "<label>" +
        label.replace("?", " (opsional)") +
        (t === "money" ? " (Rp)" : "") +
        (opts
          ? "<select" +
            attr +
            ">" +
            (t === "category" ? '<option value="">Pilih kategori</option>' : "") +
            opts
              .map(
                ([a, b]) =>
                  '<option value="' +
                  esc(a) +
                  '" ' +
                  (v === a ? "selected" : "") +
                  ">" +
                  esc(b) +
                  "</option>",
              )
              .join("") +
            "</select>"
          : "<input" +
            attr +
            ' maxlength="120" value="' +
            esc(v) +
            '" ' +
            (t === "money" || t === "count"
              ? 'type="number" step="1" min="' +
                (t === "count" ? 1 : 0) +
                '" max="' +
                (t === "count" ? 9999 : 999999999999) +
                '"'
              : 'type="' + t + '"') +
            ">") +
        "</label>"
      );
    })
    .join("");
  modal(
    k === "profile"
      ? "Detail pernikahan"
      : (id ? "Edit · " : "Tambah · ") + W[k][0],
    (hint ? '<p class="review-note">'+esc(hint)+'</p>': '') + content +
    (k==="profile" && !data.profile.length ? '<label class="checkline"><input type="checkbox" name="starter" checked> Buat timeline persiapan otomatis</label>' : '') +
    (k==="tx" && prefill ? '<label class="checkline"><input type="checkbox" name="reviewed" required> Saya sudah memeriksa tanggal, kategori, dan nominal.</label>' : ''),
    "Simpan",
    (form) => {
      const values = fields(k).map((_, i) =>
        form.elements["f" + i].value.trim(),
      );
      if (k === "tx" && values[2] === "Tabungan") values[3] = "-";
      const d = structuredClone(data),
        row = [id || uid(), ...values];
      if (k === "tx" && prefill && d.tx.some(x=>x[1].trim().toLowerCase()===row[1].trim().toLowerCase()&&x[2]===row[2]&&x[5]===row[5])) {
        if(!confirm("Transaksi dengan nama, tanggal, dan nominal yang sama sudah ada. Tetap simpan transaksi ini?"))return;
      }
      if (id) d[k][d[k].findIndex((a) => a[0] === id)] = row;
      else d[k].push(row);
      if(k==="profile" && form.elements.starter?.checked)d.timeline.push(...A.makeTimeline(values[1],today(),d.timeline,uid));
      save(d);
    },
  );
  if (k === "tx") {
    const f = $("dialog form");
    f.elements.f2.onchange = () => {
      const deposit = f.elements.f2.value === "Tabungan";
      f.elements.f3.disabled = deposit;
      f.elements.f3.parentElement.hidden = deposit;
      $("#error").textContent =
        !deposit && !data.budget.length
          ? "Tambahkan kategori di Anggaran terlebih dahulu."
          : "";
    };
    f.elements.f2.onchange();
  }
}
function samplePlan(){
 const d=empty();
 d.profile=[["sample-profile","Neo & Ney",today(150),"09:00","WIB","Gedung acara · Bandung (ilustrasi)"]];
 d.budget=[
 ["b1","Katering","32000000"],["b2","Venue","18000000"],["b3","Dekorasi","12000000"],["b4","Busana & rias","8500000"],["b5","Foto & video","7000000"],["b6","Undangan & suvenir","5000000"],["b7","Hantaran","4000000"],["b8","Administrasi & cadangan","3500000"]];
 d.tx=[
 ["t0","Setoran tabungan awal",today(-30),"Tabungan","-","35000000"],
 ["t1","Setoran tabungan kedua",today(-12),"Tabungan","-","20000000"],
 ["t2","DP venue",today(-20),"Pengeluaran","b2","7000000"],
 ["t3","DP katering",today(-16),"Pengeluaran","b1","8000000"],
 ["t4","DP dekorasi",today(-10),"Pengeluaran","b3","3000000"],
 ["t5","DP dokumentasi",today(-7),"Pengeluaran","b5","2000000"],
 ["t6","Pesanan undangan",today(-3),"Pengeluaran","b6","1500000"]];
 d.timeline=[
 ["a1","Tentukan anggaran dan prioritas",today(-20),"Tinggi","Selesai"],["a2","Survei dan booking gedung",today(-14),"Tinggi","Selesai"],["a3","Tentukan tema dan palet warna",today(-10),"Sedang","Selesai"],["a4","Susun daftar tamu",today(7),"Tinggi","Proses"],["a5","Konfirmasi paket katering",today(14),"Tinggi","Proses"],["a6","Fitting busana akad",today(27),"Sedang","Belum"],["a7","Hubungi KUA tujuan",today(35),"Tinggi","Belum"],["a8","Finalisasi visual undangan",today(50),"Rendah","Belum"],["a9","Konfirmasi RSVP & jumlah porsi",today(130),"Tinggi","Belum"],["a10","Cek susunan acara",today(148),"Tinggi","Belum"]];
 d.vendor=[
 ["v1","Vendor Venue A","Gedung resepsi","","18000000","Booking"],["v2","Vendor Katering B","Prasmanan & konsumsi","","32000000","Booking"],["v3","Vendor Dekorasi C","Pelaminan & bunga","","12000000","Booking"],["v4","Vendor Dokumentasi D","Foto & video","","7000000","Booking"],["v5","Vendor Busana E","Rias & pakaian","","8500000","Survei"]];
 d.gift=[["h1","Perlengkapan ibadah","1","600000","Dikemas"],["h2","Busana","2","800000","Dibeli"],["h3","Perawatan pribadi","1","900000","Dicari"],["h4","Aksesori","1","450000","Dicari"],["h5","Kotak hantaran","5","500000","Dibeli"]];
 d.docs=[["k1","Konfirmasi persyaratan dan jadwal ke KUA","Bersama","Proses"],["k2","Identitas diri","CPP","Lengkap"],["k3","Identitas diri","CPW","Lengkap"],["k4","Kartu keluarga","CPP","Lengkap"],["k5","Kartu keluarga","CPW","Belum"],["k6","Pasfoto","CPP","Belum"],["k7","Pasfoto","CPW","Belum"]];
 d.guest=[["g1","Keluarga inti pihak CPP","CPP","20","Hadir",""],["g2","Keluarga besar pihak CPP","CPP","45","Menunggu",""],["g3","Rekan kerja pihak CPP","CPP","25","Hadir",""],["g4","Teman kampus pihak CPP","CPP","20","Menunggu",""],["g5","Keluarga inti pihak CPW","CPW","20","Hadir",""],["g6","Keluarga besar pihak CPW","CPW","50","Menunggu",""],["g7","Rekan kerja pihak CPW","CPW","25","Hadir",""],["g8","Sahabat pihak CPW","CPW","15","Hadir",""],["g9","Tetangga pihak CPW","CPW","20","Menunggu",""],["g10","Rekan lain pihak CPP","CPP","10","Tidak hadir",""]];
 return d;
}
function resetDemo(){
 data=samplePlan();user="Ilustrasi";version=0;page="home";filter=query="";if(dialog.open)dialog.close();render();window.scrollTo(0,0);
}
function quickPanel(){
 return '<section class="quick"><div class="quickintro"><span>SMART PLANNING</span><h2>Langkah kecil, hari besar.</h2><p>Otomatiskan persiapan tanpa kehilangan kendali.</p></div><div class="quickactions"><button data-action="receipt">'+ic("Receipt")+'<b>Pindai struk</b><small>Isi transaksi</small></button><button data-action="autotimeline">'+ic("ListChecks")+'<b>Susun timeline</b><small>Dari tanggal acara</small></button><button data-action="autobudget">'+ic("Wallet")+'<b>Atur anggaran</b><small>Alokasi otomatis</small></button></div></section>';
}
function moduleAutomation(k){
 const actions={tx:["receipt","Receipt","Pindai struk / kwitansi"],timeline:["autotimeline","ListChecks","Buat timeline otomatis"],budget:["autobudget","Wallet","Alokasi otomatis"],docs:["autodocs","Files","Siapkan daftar cek"]};
 const v=actions[k];return v?'<button class="secondary smart-button" data-action="'+v[0]+'">'+ic(v[1])+esc(v[2])+'</button>':'';
}
function autoTimeline(){
 const added=A.makeTimeline(data.profile[0][2],today(),data.timeline,uid);
 if(!added.length)return toast("Seluruh tugas panduan sudah ada.");
 modal("Susun timeline otomatis",'<p>'+added.length+' tugas baru disesuaikan dengan tanggal acara. Tugas yang sudah ada tidak diulang. Tenggat yang terlewat ditempatkan pada hari ini.</p><ul class="suggestions">'+added.map(r=>'<li>'+esc(r[1])+' <small>'+date(r[2])+'</small></li>').join('')+'</ul>',"Tambahkan tugas",()=>{const d=structuredClone(data);d.timeline.push(...added);save(d)});
}
function autoBudget(){
 if(data.budget.length)return toast("Alokasi otomatis tersedia saat anggaran masih kosong. Data anggaran yang sudah ada tidak diubah.");
 modal("Alokasi anggaran otomatis",'<p>Masukkan total target. Pembagian awal bisa disesuaikan sesudah disimpan; tidak dianggap sebagai pengeluaran.</p><label>Total target (Rp)<input type="number" name="total" min="1" max="999999999999" step="1" required></label><div class="review-note">Katering 35% · Venue 20% · Dekorasi 13% · Busana & rias 10% · Dokumentasi 8% · Undangan & suvenir 5% · Hantaran 4% · Cadangan 5%</div>',"Buat kategori anggaran",f=>{const d=structuredClone(data);d.budget=A.makeBudget(f.elements.total.value,uid);save(d)});
}
function autoDocs(){
 const suggestions=[["Identitas diri","CPP"],["Identitas diri","CPW"],["Kartu keluarga","CPP"],["Kartu keluarga","CPW"],["Pasfoto","CPP"],["Pasfoto","CPW"],["Konfirmasi persyaratan dan jadwal ke KUA","Bersama"]];
 const rows=suggestions.filter(([n,p])=>!data.docs.some(r=>r[1]===n&&r[2]===p)).map(([n,p])=>[uid(),n,p,"Belum"]);
 if(!rows.length)return toast("Daftar cek sudah tersedia.");
 modal("Daftar cek administrasi",'<p>Tambahkan '+rows.length+' pengingat awal. Ini bukan daftar persyaratan resmi atau lengkap: konfirmasi langsung dengan KUA tujuan.</p><ul class="suggestions">'+rows.map(r=>'<li>'+esc(r[1])+' · '+esc(r[2])+'</li>').join('')+'</ul>',"Tambahkan pengingat",()=>{const d=structuredClone(data);d.docs.push(...rows);save(d)});
}
function receiptDialog(){
 if(!data.budget.length){go("budget");return toast("Susun kategori anggaran terlebih dahulu agar pengeluaran bisa dicatat.");}
 modal("Pindai struk / kwitansi",'<p>Gunakan gambar struk fiktif pada mode demo. Foto diproses dengan OCR di perangkat ini dan tidak dikirim ke server. Teks atau hasil scan harus diperiksa sebelum transaksi disimpan.</p><label class="upload">Pilih gambar struk <input type="file" name="receipt" accept="image/jpeg,image/png,image/webp,image/bmp"></label><button type="button" class="secondary" id="scan">Baca gambar</button><div id="scan-status" role="status"></div><label>Hasil teks / tempel isi struk<textarea name="raw" rows="7" placeholder="Nama toko, tanggal, total bayar..." maxlength="20000"></textarea></label>',"Periksa transaksi",f=>{
  if(!f.elements.raw.value.trim()){ $("#error").textContent="Baca gambar atau tempel isi struk dahulu.";return; }
  const parsed=A.parseReceipt(f.elements.raw.value), cat=A.suggestCategory(f.elements.raw.value,data.budget);
  edit("tx",undefined,[parsed.vendor,parsed.date,"Pengeluaran",cat,parsed.amount],(parsed.ambiguous?"Total tidak pasti. ":"")+"Pastikan nama, tanggal, nominal, dan kategori sesuai struk. Foto dan teks mentah tidak disimpan.");
 });
 const form=$("dialog form"), scan=$("#scan");
 scan.onclick=async ()=>{
  scan.disabled=true;form.elements.receipt.disabled=true;const submit=form.querySelector('button.primary');submit.disabled=true;
  const status=$("#scan-status");
  try{status.textContent="Memuat mesin OCR…";form.elements.raw.value=await A.recognize(form.elements.receipt.files[0],(step,pct)=>{status.textContent="Memproses gambar · "+step+" "+pct+"%";});status.textContent="Selesai. Periksa teks lalu lanjutkan.";
  }catch(e){status.textContent="OCR belum berhasil. "+e.message+" Kamu dapat menempel teks secara manual.";
  }finally{scan.disabled=false;form.elements.receipt.disabled=false;submit.disabled=false;}
 };
}
function settingsPanel(){
 return '<article class="settings-card"><h2>Mode demo</h2><p>Semua informasi fiktif. Perubahan ditahan di memori halaman dan hilang saat dimuat ulang. Tidak ada akses ke data rencana pribadi.</p><button class="secondary" data-action="reset">Kembalikan data awal</button></article>';
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action],button");
  if (!b || busy) return;
  const { page: k, action, edit: id, delete: del, check } = b.dataset;
  if (k) return go(k);
  if (id) return edit(page === "home" ? "timeline" : page, id);
  if (check) {
    const d = structuredClone(data);
    d.timeline.find((r) => r[0] === check)[4] = "Selesai";
    return save(d);
  }
  if (del) {
    if (page === "budget" && data.tx.some((r) => r[4] === del))
      return toast("Kategori masih digunakan. Pindahkan transaksinya dahulu.");
    return modal(
      "Hapus data?",
      "<p>" +
        esc(data[page].find((r) => r[0] === del)[1]) +
        " akan dihapus.</p>",
      "Hapus",
      () => {
        const d = structuredClone(data);
        d[page] = d[page].filter((r) => r[0] !== del);
        save(d);
      },
    );
  }
  if (action === "new") edit(page);
  if (action === "receipt") return receiptDialog();
  if (action === "autotimeline") return autoTimeline();
  if (action === "autobudget") return autoBudget();
  if (action === "autodocs") return autoDocs();
  if (action === "reset") {resetDemo();return toast("Data ilustrasi dikembalikan.");}
  if (action === "task") edit("timeline");
  if (action === "profile") edit("profile", data.profile[0]?.[0]);
  if (action === "menu") root.classList.toggle("open");
  if (action === "close") dialog.close();
  if (action === "exit") return location.assign("https://ardianz.my.id/#projects");
});
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("[data-page]")) root.classList.remove("open");
  },
  true,
);
setInterval(clock, 1000);
resetDemo();
