const $ = (s) => document.querySelector(s),
  I = (n) => icons[n],
  h = (s) =>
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
  money = (v) => "Rp " + Number(v).toLocaleString("id-ID");
const seed = JSON.parse($("#payload").textContent),
  { schema, demo, csrf } = seed,
  offline = !csrf,
  store = "bellagio-demo-v2";
let d = seed.data;
// Public showcase: no resident records read from browser storage.
const menu = {
  home: ["Ringkasan", "LayoutDashboard"],
  warga: ["Data warga", "Users"],
  rumah: ["Data rumah", "House"],
  iuran: ["Iuran warga", "Wallet"],
  periode: ["Periode iuran", "CalendarDays"],
  pengurus_rt: ["Pengurus RT", "Contact"],
  pengurus_rw: ["Pengurus RW", "ShieldCheck"],
  master: ["Data master", "Layers"],
};
Object.assign(menu, {
  home: ["Beranda", "LayoutDashboard"],
  pengumuman: ["Pengumuman", "Megaphone"],
  warga: ["Penduduk", "Users"],
  surat: ["Layanan surat", "FileText"],
  aduan: ["Pengaduan warga", "MessageCircle"],
  kas: ["Buku kas RT", "ChartColumn"],
  kegiatan: ["Kelola kegiatan", "CalendarDays"],
  laporan: ["Laporan & ekspor", "Download"],
  info: ["Informasi RT", "BookOpen"],
  panduan: ["Panduan & materi", "CircleHelp"],
  aturan: ["Tata tertib", "BookOpen"],
  akun: ["Manajemen pengguna", "ShieldCheck"],
  logrt: ["Log aktivitas", "Clock3"],
  pengaturan: ["Pengaturan sistem", "Settings"],
});
menu.langganan = ["Paket & langganan", "Receipt"];
const titles = {
  blok: "Blok",
  hubungan_keluarga: "Hubungan keluarga",
  jabatan_rt: "Jabatan RT",
  jabatan_rw: "Jabatan RW",
  perumahan: "Perumahan",
  rt: "RT",
  rw: "RW",
  tipe_hubungan: "Tipe hubungan",
  tipe_iuran: "Tipe iuran",
  tipe_periode: "Tipe periode",
};
const label = (k) =>
  menu[k]?.[0] ||
  titles[k] ||
  k
    .replace(/_id$/, "")
    .replaceAll("_", " ")
    .replace(/^./, (x) => x.toUpperCase());
const get = (k, id) => d[k].find((r) => r.id == id),
  name = (k, r) =>
    !r
      ? "—"
      : k === "warga"
        ? [r.nama_depan, r.nama_belakang].filter(Boolean).join(" ")
        : r.nama || "#" + r.id;
const value = (k, f, r) => {
  const [t] = schema[k][f],
    v = r[f];
  if (t === "password") return "—";
  if (t === "ident") return mask(v);
  return d[t]
    ? name(t, get(t, v))
    : t === "flag"
      ? f === "kelamin"
        ? +v
          ? "Laki-laki"
          : "Perempuan"
        : +v
          ? "Ya"
          : "Tidak"
      : f === "nominal"
        ? money(v)
        : v || "—";
};
const key = (k, f) =>
  ({
    warga_id: "Warga",
    rumah_id: "Rumah",
    rt_id: "RT",
    rw_id: "RW",
    nominal: "Nominal (Rp)",
    status_kepala_keluarga: "Kepala keluarga",
  })[f] || label(f);
let page = "home",
  q = "",
  period = "",
  filter = "",
  current = 0,
  timer;
function msg(t) {
  clearTimeout(timer);
  $("output").textContent = t;
  $("output").hidden = false;
  timer = setTimeout(() => ($("output").hidden = true), 3000);
}
const btn = (k, text) =>
  '<button data-go="' + k + '">' + text + I("ArrowUpRight") + "</button>";
function render() {
  shell();
  if (special()) return;
  if (page === "home") {
    home();
    extraHome();
  } else if (page === "master")
    $("#content").innerHTML =
      '<div class="master">' +
      Object.entries(titles)
        .map(([k, l]) => btn(k, h(l) + " · " + d[k].length))
        .join("") +
      "</div>";
  else list();
}
function home() {
  const periods = d.periode
    .slice()
    .sort(
      (a, b) => a.tanggal_mulai.localeCompare(b.tanggal_mulai) || a.id - b.id,
    );
  const p = periods.at(-1),
    type = p && get("tipe_iuran", p.tipe_iuran_id);
  const houses = d.rumah.filter((r) => !type || r.rt_id == type.rt_id);
  const paid = (id) =>
    d.iuran
      .filter((x) => x.periode_id == id && approved(x))
      .reduce((s, x) => s + Number(x.nominal), 0);
  const total = paid(p?.id),
    goal = houses.length * (type?.nominal || 0),
    percent = goal ? Math.round((total * 100) / goal) : 0;
  const recent = periods.slice(-6),
    max = Math.max(...recent.map((a) => paid(a.id)), 1);
  function stat(k, l, v, s, i) {
    return (
      '<button data-go="' +
      k +
      '" class="box stat"><span>' +
      I(i) +
      l +
      "</span><strong>" +
      v +
      "</strong><em>" +
      s +
      "</em></button>"
    );
  }
  const active = residents();
  $("#content").innerHTML =
    '<section class="hero"><div class="over">' +
    I("MapPin") +
    ' WONDERFUL CIKARANG CITY</div><h2>Cluster Bellagio</h2><p>Selamat datang, Pengurus Bellagio.</p><button class="primary" data-add="iuran">' +
    I("Plus") +
    ' Catat iuran</button><button class="ghost" data-add="warga">' +
    I("Users") +
    ' Tambah warga</button></section><div class="stats">' +
    stat("warga", "Total warga", active.length, "Warga aktif", "Users") +
    stat(
      "rumah",
      "Total rumah",
      d.rumah.length,
      d.blok.length + " blok perumahan",
      "House",
    ) +
    stat(
      "warga",
      "Kepala keluarga",
      active.filter((r) => +r.status_kepala_keluarga).length,
      "Terdata di lingkungan",
      "Contact",
    ) +
    stat(
      "iuran",
      "Iuran terkumpul",
      money(total),
      h(p?.nama || "Belum ada periode"),
      "Wallet",
    ) +
    '</div><div class="pair"><article><div class="row"><h3>Tren penerimaan</h3>' +
    btn("iuran", "Detail") +
    '</div><p>Iuran per periode · Rupiah</p><div class="bars">' +
    (recent
      .map(
        (a) =>
          '<button data-period="' +
          a.id +
          '" title="' +
          money(paid(a.id)) +
          '"><b>' +
          new Intl.NumberFormat("id-ID", {
            notation: "compact",
            maximumFractionDigits: 2,
          }).format(paid(a.id)) +
          '</b><i style="height:' +
          (paid(a.id) / max) * 105 +
          'px"></i><span>' +
          h(
            /^\d{4}-\d\d$/.test(a.nama)
              ? new Date(a.nama + "-01T12:00").toLocaleString("id-ID", {
                  month: "short",
                })
              : a.nama,
          ) +
          "</span></button>",
      )
      .join("") || btn("periode", "Buat periode")) +
    '</div></article><article><div class="row"><h3>Target iuran</h3>' +
    btn("periode", "Periode") +
    "</div><p>" +
    h(type?.nama || "Belum ada iuran") +
    " · " +
    h(p?.nama || "—") +
    '</p><div class="donut"><div class="ring" style="--val:' +
    Math.min(100, percent) +
    '%"><strong>' +
    (goal ? percent + "%" : "—") +
    "</strong></div><div><p>Target</p><strong>" +
    money(goal) +
    "</strong><p>Sisa target</p><strong>" +
    money(Math.max(0, goal - total)) +
    '</strong></div></div></article></div><article><div class="row"><h3>Catatan iuran terbaru</h3>' +
    btn("iuran", "Lihat semua") +
    '</div><div class="latest">' +
    (d.iuran
      .slice()
      .reverse()
      .slice(0, 5)
      .map(
        (x) =>
          '<button data-payment="' +
          x.id +
          '"><span class="badge">' +
          I("Receipt") +
          "</span><div>" +
          h(value("iuran", "pembayar_id", x)) +
          "<p>Rumah " +
          h(value("iuran", "rumah_id", x)) +
          " · " +
          h(value("iuran", "periode_id", x)) +
          " · " +
          h(x.status || "Disetujui") +
          "</p></div><strong>" +
          money(x.nominal) +
          "</strong>" +
          I("ChevronRight") +
          "</button>",
      )
      .join("") || "<p>Belum ada pembayaran.</p>") +
    "</div></article>";
}
function list() {
  const k = page;
  $("#content").innerHTML =
    '<article><div class="tools"><input type="search" id="find" placeholder="Cari ' +
    label(k).toLowerCase() +
    '…" aria-label="Cari">' +
    (k === "iuran"
      ? '<select id="period" aria-label="Periode"><option value="">Semua periode</option>' +
        d.periode
          .slice()
          .reverse()
          .map(
            (r) =>
              '<option value="' +
              r.id +
              '" ' +
              (period == r.id ? "selected" : "") +
              ">" +
              h(r.nama) +
              "</option>",
          )
          .join("") +
        "</select>"
      : "") +
    '<button id="csv">' +
    I("Download") +
    ' CSV</button><button class="primary" data-add="' +
    k +
    '">' +
    I("Plus") +
    ' Tambah</button></div><div id="rows"></div></article>';
  $("#find").value = q;
  $("#find").oninput = (e) => {
    q = e.target.value;
    current = 0;
    rows();
  };
  if ($("#period"))
    $("#period").onchange = (e) => {
      period = e.target.value;
      current = 0;
      rows();
    };
  rows();
}
function rows() {
  const k = page,
    f = Object.keys(schema[k]);
  let items = d[k]
    .filter(
      (r) =>
        (!period || r.periode_id == period) &&
        f.some((c) =>
          String(value(k, c, r))
            .toLowerCase()
            .includes(q.toLowerCase()),
        ),
    )
    .reverse();
  current = Math.max(0, Math.min(current, Math.ceil(items.length / 12) - 1));
  $("#rows").innerHTML =
    "<p>" +
    items.length +
    " data" +
    (k === "iuran"
      ? " · " +
        money(items.filter(approved).reduce((s, x) => s + Number(x.nominal), 0))
      : "") +
    '</p><div class="scroll"><table><thead><tr><th>Aksi</th>' +
    f.map((c) => "<th>" + key(k, c) + "</th>").join("") +
    "</tr></thead><tbody>" +
    items
      .slice(12 * current, 12 * current + 12)
      .map(
        (r) =>
          '<tr><td><button aria-label="Edit" data-edit="' +
          r.id +
          '">' +
          I("Pencil") +
          '</button><button aria-label="Hapus" data-del="' +
          r.id +
          '">' +
          I("Trash2") +
          "</button></td>" +
          f.map((c) => "<td>" + h(value(k, c, r)) + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    '</tbody></table></div><div class="pages"><button data-act="prev" ' +
    (!current ? "disabled" : "") +
    ">Sebelumnya</button>" +
    (current + 1) +
    " / " +
    Math.max(1, Math.ceil(items.length / 12)) +
    '<button data-act="next" ' +
    (12 * (current + 1) >= items.length ? "disabled" : "") +
    ">Berikutnya</button></div>";
  $("#csv").onclick = () => {
    const lines = [
      f.map((c) => key(k, c)),
      ...items.map((r) =>
        f.map((c) => (c === "nominal" ? r[c] : value(k, c, r))),
      ),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            lines
              .map((row) =>
                row
                  .map(
                    (v) =>
                      '"' +
                      String(v)
                        .replace(/^\s*[=+@-]/, "'$&")
                        .replaceAll('"', '""') +
                      '"',
                  )
                  .join(";"),
              )
              .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "Bellagio-" + k + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
}
const dialog = $("dialog");
function modal(title, content, submit, fn) {
  dialog.innerHTML =
    '<form><div class="row"><h3>' +
    title +
    '</h3><button type="button" data-act="close" aria-label="Tutup">' +
    I("X") +
    "</button></div>" +
    content +
    '<p role="alert"></p><button class="primary">' +
    submit +
    "</button></form>";
  $("dialog form").onsubmit = async (e) => {
    e.preventDefault();
    const b = $("dialog .primary");
    b.disabled = true;
    try {
      await fn(new FormData(e.target));
    } catch {
      $("dialog [role=alert]").textContent =
        "Gagal menyimpan. Periksa isian, koneksi, dan keterkaitan data.";
    } finally {
      b.disabled = false;
    }
  };
  dialog.showModal();
}
function edit(k, id, preset = {}) {
  dialog.dataset.editId = id || "";
  const r = get(k, id) || {
    tanggal: now(),
    tayang: now(),
    semat: 0,
    penulis: seed.actor,
    petugas: seed.actor,
    diinput: seed.actor,
    masuk: now(),
    status: {
      iuran: "Disetujui",
      surat: "Diajukan",
      aduan: "Baru",
      pengumuman: "Draf",
    }[k],
    verifikasi: "Menunggu",
    ...preset,
  };
  const fields = Object.entries(schema[k])
    .map(([f, [t, required]]) => {
      const attr = ' name="' + f + '" ' + (required ? "required" : "");
      if (t === "long")
        return (
          "<label>" +
          key(k, f) +
          '<textarea rows="4" maxlength="4000" ' +
          attr +
          ">" +
          h(r[f]) +
          "</textarea></label>"
        );
      if (t === "password")
        return offline
          ? ""
          : "<label>Sandi " +
              (id ? "(kosongkan jika tetap)" : "") +
              '<input type="password" name="sandi" minlength="12" maxlength="72" autocomplete="new-password" ' +
              (id ? "" : "required") +
              "></label>";
      if (offline && (t === "ident" || ["whatsapp","telepon"].includes(f))) return "";
      if (t === "ident")
        return (
          "<label>" +
          f.toUpperCase() +
          ' (opsional)<input name="' +
          f +
          '" inputmode="numeric" pattern="[0-9]{16}" maxlength="16" value="' +
          h(r[f]) +
          '"></label>'
        );
      const choices = t.includes("|")
        ? t.split("|").map((y) => [y, y])
        : d[t]
          ? d[t].map((x) => [x.id, name(t, x)])
          : t === "flag"
            ? [
                [1, f === "kelamin" ? "Laki-laki" : "Ya"],
                [0, f === "kelamin" ? "Perempuan" : "Tidak"],
              ]
            : null;
      return (
        "<label>" +
        key(k, f) +
        (required ? " *" : "") +
        (choices
          ? "<select" +
            attr +
            '><option value="">' +
            (choices.length ? "Pilih…" : "Tambahkan " + label(t) + " dahulu") +
            "</option>" +
            choices
              .map(
                ([v, n]) =>
                  '<option value="' +
                  v +
                  '" ' +
                  (r[f] == v ? "selected" : "") +
                  ">" +
                  h(n) +
                  "</option>",
              )
              .join("") +
            "</select>"
          : "<input" +
            attr +
            ' maxlength="255" type="' +
            t +
            '" ' +
            (t === "number" ? 'min="0" max="4294967295"' : "") +
            ' value="' +
            h(r[f]) +
            '">') +
        "</label>"
      );
    })
    .join("");
  modal((id ? "Edit " : "Tambah ") + label(k), fields, "Simpan", (form) =>
    save(k, id, normalize(k, Object.fromEntries(form))),
  );
}
async function save(table, id, row, remove = false) {
  if (offline) {
    const copy = structuredClone(d);
    if (
      table === "iuran" &&
      !remove &&
      get("rumah", row.rumah_id)?.rt_id !=
        get("tipe_iuran", get("periode", row.periode_id)?.tipe_iuran_id)?.rt_id
    )
      throw Error();
    if (
      table === "akun" &&
      !remove &&
      (row.nama === "admin" ||
        d.akun.some((x) => x.nama === row.nama && x.id != id))
    )
      throw Error();
    if (table === "pengumuman" && remove)
      copy.pembaca = copy.pembaca.filter((x) => x.pengumuman_id != id);
    if (table === "balasan" && !remove) {
      const ad = copy.aduan.find((x) => x.id == row.aduan_id);
      if (ad.status === "Baru") ad.status = "Ditangani";
    }
    if (remove) {
      for (const [k, cols] of Object.entries(schema))
        for (const [f, [type]] of Object.entries(cols))
          if (type === table && copy[k].some((x) => x[f] == id)) throw Error();
      copy[table] = copy[table].filter((r) => r.id != id);
    } else if (id)
      Object.assign(
        copy[table].find((x) => x.id == id),
        row,
      );
    else
      copy[table].push({
        id: Math.max(0, ...copy[table].map((x) => +x.id)) + 1,
        ...row,
      });
    copy.logrt.push({
      id: copy.logrt.length + 1,
      waktu: new Date().toISOString(),
      pelaku: seed.actor,
      aktivitas: (remove ? "Hapus " : id ? "Ubah " : "Tambah ") + label(table),
    });
    // Changes remain in this tab only.
    d = copy;
    dialog.close();
    render();
    msg("Data demo diperbarui");
  } else {
    const res = await fetch("./", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF": csrf },
      body: JSON.stringify({ table, id, row, remove }),
    });
    if (!(await res.json()).ok) throw Error();
    location.reload();
  }
}
function route() {
  page = location.hash.slice(1);
  tab = "";
  selected = 0;
  category = "";
  ageFilter = "";
  block = "";
  if (!Object.hasOwn(menu, page) && !Object.hasOwn(titles, page)) page = "home";
  q = "";
  current = 0;
  if (page !== "iuran") period = "";
  $("#app").classList.remove("open");
  render();
  scrollTo(0, 0);
}
addEventListener("hashchange", route);
document.onclick = async (e) => {
  const el = e.target.closest("button,#shade");
  if (!el) return;
  const a = el.dataset;
  if (a.go) {
    dialog.close();
    period = "";
    if (page === a.go) route();
    else location.hash = a.go;
  }
  if (a.period) {
    period = a.period;
    location.hash = "iuran";
  }
  if (a.add) edit(a.add, 0, a.initial ? JSON.parse(a.initial) : {});
  if (a.edit) edit(a.kind || page, a.edit);
  if (a.payment && !readOnly) edit("iuran", a.payment);
  if (a.del)
    modal(
      "Hapus data?",
      "<p>Data yang masih dipakai modul lain tidak dapat dihapus.</p>",
      "Hapus",
      () => save(a.kind || page, a.del, null, true),
    );
  if (a.cmd) await command(a);
  if (a.act === "close") dialog.close();
  if (a.act === "menu") $("#app").classList.toggle("open");
  if (a.act === "prev" || a.act === "next") {
    current += a.act === "next" ? 1 : -1;
    rows();
  }
  if (a.act === "exit") {
    if (demo && !offline) {
      location.hash = "home";
      return;
    }
    if (offline)
      modal(
        "Reset demo?",
        "<p>Perubahan sesi ini akan dikembalikan ke data contoh.</p>",
        "Reset",
        () => {
          // Reset from the bundled synthetic sample.
          location.reload();
        },
      );
    else {
      await fetch("./", {
        method: "POST",
        headers: { "X-CSRF": csrf },
        body: JSON.stringify({ logout: true }),
      });
      location.reload();
    }
  }
};

let installation;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installation = e;
  render();
});
let tab = "",
  selected = 0,
  category = "",
  ageFilter = "",
  block = "",
  profile = "agama",
  exportRows = [],
  exportHeaders = [];
const admin = seed.role === "Admin",
  readOnly = seed.role === "Petugas";
const now = () => new Date(Date.now() + 25200000).toISOString().slice(0, 10);
const mask = (v) => (v ? "•••• •••• •••• " + String(v).slice(-4) : "—");
const residents = () =>
  d.warga.filter(
    (r) =>
      !r.tanggal_wafat && (!r.verifikasi || r.verifikasi === "Terverifikasi"),
  );
const approved = (r) => !r.status || r.status === "Disetujui";
const totalOf = (rows) => rows.reduce((s, r) => s + Number(r.nominal), 0);
const full = (r) => name("warga", r),
  who = (id) => full(get("warga", id));
const html = (s) => ($("#content").innerHTML = s);
const tag = (s) =>
  '<span class="tag ' +
  (["Menunggu", "Baru", "Diajukan", "Sebagian", "Belum bayar", "Draf"].includes(
    s,
  )
    ? "warn"
    : "") +
  '">' +
  h(s) +
  "</span>";
const initials = (s) =>
  '<span class="badge">' +
  h(
    s
      .split(" ")
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
  ) +
  "</span>";
const cmd = (a, text, id = "", cl = "") =>
  '<button class="' +
  cl +
  '" data-cmd="' +
  a +
  '" data-id="' +
  h(id) +
  '">' +
  text +
  "</button>";
const add = (k, t, initial = {}) =>
  '<button class="primary" data-add="' +
  k +
  '" data-initial="' +
  h(JSON.stringify(initial)) +
  '">' +
  I("Plus") +
  t +
  "</button>";
const actions = (k, id) =>
  '<div class="actions"><button aria-label="Edit" data-kind="' +
  k +
  '" data-edit="' +
  id +
  '">' +
  I("Pencil") +
  '</button><button aria-label="Hapus" data-kind="' +
  k +
  '" data-del="' +
  id +
  '">' +
  I("Trash2") +
  "</button></div>";
const tabs = (items, cur, action = "tab") =>
  '<div class="tabs">' +
  items
    .map(([v, l, n]) =>
      cmd(
        action,
        h(l) + (n == null ? "" : " <b>" + n + "</b>"),
        v,
        cur === v ? "chosen" : "",
      ),
    )
    .join("") +
  "</div>";
const choose = (id, placeholder, arr, val) =>
  '<select aria-label="' +
  placeholder +
  '" id="' +
  id +
  '"><option value="">' +
  placeholder +
  "</option>" +
  arr
    .map(
      ([a, b]) =>
        '<option value="' +
        h(a) +
        '" ' +
        (a == val ? "selected" : "") +
        ">" +
        h(b) +
        "</option>",
    )
    .join("") +
  "</select>";
const find = (text = "Cari…") =>
  '<input id="search" type="search" placeholder="' +
  text +
  '" value="' +
  h(q) +
  '">';
const matches = (...vs) =>
  vs.join(" ").toLowerCase().includes(q.toLowerCase().trim());
const stats = (items) =>
  '<div class="stats">' +
  items
    .map(
      ([l, v, n]) =>
        '<div class="box stat"><span>' +
        l +
        "</span><strong>" +
        h(v) +
        "</strong><em>" +
        h(n) +
        "</em></div>",
    )
    .join("") +
  "</div>";
const empty = '<p class="empty">Tidak ada data untuk pilihan ini.</p>';
const table = (headers, rows) =>
  '<div class="scroll"><table><thead><tr>' +
  headers.map((l) => "<th>" + l + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>")
    .join("") +
  "</tbody></table></div>" +
  (rows.length ? "" : empty);
const review = () => d.warga.filter((r) => r.verifikasi === "Menunggu");
const tickets = () => d.aduan.filter((r) => r.status === "Baru");
const queue = () => d.surat.filter((r) => r.status === "Diajukan");
function normalize(k, r) {
  if (k === "surat") {
    if (["Disetujui", "Diambil"].includes(r.status) && !r.disetujui)
      r.disetujui = now();
    if (r.status === "Diambil" && !r.diambil) r.diambil = now();
    if (
      r.nomor &&
      d.surat.some(
        (x) => x.nomor === r.nomor && x.id != $("dialog").dataset.editId,
      )
    )
      throw Error();
  }
  return r;
}
function shell() {
  const groups = {
    Utama: ["home", "pengumuman"],
    Kependudukan: ["warga", "rumah"],
    "Layanan & keuangan": ["surat", "aduan", "iuran", "kas", "kegiatan"],
    "Informasi & laporan": ["laporan", "info", "panduan"],
    "Pengaturan & sistem": [
      ...(admin ? ["akun", "logrt", "pengaturan", "langganan"] : []),
      "master",
    ],
  };
  const counts = {
    aduan: tickets().length,
    warga: review().length,
    surat: queue().length,
  };
  const nav = Object.entries(groups)
    .map(
      ([group, keys]) =>
        "<section><small>" +
        group.toUpperCase() +
        "</small>" +
        keys
          .map(
            (k) =>
              '<button class="' +
              (page === k ? "on" : "") +
              '" data-go="' +
              k +
              '">' +
              I(menu[k][1]) +
              label(k) +
              (counts[k] ? "<b>" + counts[k] + "</b>" : "") +
              "</button>",
          )
          .join("") +
        "</section>",
    )
    .join("");
  document.body.classList.toggle("reader", readOnly);
  $("#app").innerHTML =
    '<aside><div class="brand"><img src="rt-logo.png" alt="Wonderful Cikarang City"><div><strong>Cluster Bellagio</strong><p>' +
    h(seed.role) +
    ' RT / RW</p></div></div><input id="lookup" placeholder="Cari menu…" aria-label="Cari menu">' +
    nav +
    '<button class="exit" data-act="exit">' +
    I("LogOut") +
    (offline ? "Reset demo" : demo ? "Beranda" : "Keluar") +
    '</button></aside><div id="shade" data-act="menu"></div><main><header><button id="toggle" aria-label="Menu" data-act="menu">' +
    I("Menu") +
    '</button><button data-go="home" class="location">' +
    I("House") +
    "<div>" +
    h(d.pengaturan[0]?.nama || "Cluster Bellagio - Wonderful Cikarang City") +
    "<p>" +
    h(d.rt[0]?.nama || "RT") +
    " / " +
    h(get("rw", d.rt[0]?.rw_id)?.nama || "RW") +
    '</p></div></button><div class="right">' +
    (demo ? "<b>Demo</b>" : "") +
    cmd("install", I("Download")) +
    cmd("ask", I("Search") + "<span>Tanya Bellagio</span>") +
    cmd(
      "alerts",
      I("Bell") +
        "<sup>" +
        (counts.aduan + counts.warga + counts.surat) +
        "</sup>",
    ) +
    btn("panduan", I("CircleHelp")) +
    cmd("theme", I(document.body.classList.contains("dark") ? "Sun" : "Moon")) +
    initials(seed.actor) +
    '</div></header><div class="heading"><h1>' +
    label(page) +
    "</h1><p>" +
    (readOnly
      ? "Mode baca saja"
      : demo
        ? "Data ilustrasi · Jangan masukkan identitas asli"
        : "Portal pengurus") +
    '</p></div><div id="content"></div><footer>Cluster Bellagio · Wonderful Cikarang City' +
    (offline ? " · Data fiktif · Perubahan sementara · Ardianz Project" : "") +
    ' · <a href="/#projects">Kembali ke portofolio</a></footer></main>';
  for (const [act, title] of Object.entries({
    install: "Pasang aplikasi",
    theme: "Ubah tema",
    alerts: "Notifikasi",
    ask: "Tanya Bellagio",
  })) {
    let b = $("[data-cmd=" + act + "]");
    b.title = title;
    b.setAttribute("aria-label", title);
  }
  $("#lookup").oninput = (e) => {
    for (const s of document.querySelectorAll("aside section")) {
      for (const b of s.querySelectorAll("button"))
        b.hidden = !b.textContent
          .toLowerCase()
          .includes(e.target.value.toLowerCase());
      s.hidden = !s.querySelector("button:not([hidden])");
    }
  };
}
function extraHome() {
  const a = residents(),
    dist = new Map();
  for (const r of a) {
    let v = r[profile] || "Belum diisi";
    dist.set(v, (dist.get(v) || 0) + 1);
  }
  const box = (k, t, body) =>
    '<article><div class="row"><h3>' +
    t +
    "</h3>" +
    btn(k, label(k)) +
    "</div>" +
    body +
    "</article>";
  const latest = d.warga
    .slice(-6)
    .reverse()
    .map((r) => [
      initials(full(r)) + h(full(r)),
      h(r.diinput || "—"),
      tag(r.verifikasi || "Terverifikasi"),
      h(r.masuk || "—"),
    ]);
  const count = (s) =>
    d.logrt.filter(
      (x) =>
        x.aktivitas === s &&
        Date.now() -
          Date.parse(
            x.waktu.includes("T")
              ? x.waktu
              : x.waktu.replace(" ", "T") + "+07:00",
          ) <
          86400000,
    ).length;
  const content =
    box(
      "warga",
      "Warga terbaru",
      table(["Warga", "Diinput", "Status", "Masuk"], latest),
    ) +
    box(
      "warga",
      "Profil penduduk",
      tabs(
        [
          ["agama", "Agama"],
          ["pekerjaan", "Pekerjaan"],
          ["perkawinan", "Status kawin"],
        ],
        profile,
        "profile",
      ) +
        [...dist]
          .map(
            ([v, n]) =>
              '<div class="row">' +
              h(v) +
              "<b>" +
              n +
              " · " +
              Math.round((n * 100) / a.length) +
              '%</b></div><progress max="' +
              a.length +
              '" value="' +
              n +
              '"></progress>',
          )
          .join(""),
    );
  $("#content").insertAdjacentHTML(
    "beforeend",
    '<div class="pair">' +
      content +
      (admin
        ? box(
            "logrt",
            "Aktivitas terbaru",
            d.logrt
              .slice(-5)
              .reverse()
              .map(
                (r) =>
                  '<div class="line">' +
                  initials(r.pelaku) +
                  "<div>" +
                  h(r.aktivitas) +
                  "<p>" +
                  h(r.pelaku) +
                  " · " +
                  h(r.waktu) +
                  "</p></div></div>",
              )
              .join(""),
          ) +
          box(
            "akun",
            "Keamanan & pengguna",
            '<p>Login dalam 24 jam terakhir</p><div class="line">' +
              count("Login berhasil") +
              " berhasil · " +
              count("Login gagal") +
              " gagal</div><h4>Akun aktif</h4>Admin · 1" +
              ["Pengurus", "Petugas"]
                .map(
                  (n) =>
                    '<div class="line">' +
                    n +
                    " · " +
                    d.akun.filter((x) => +x.aktif && x.peran === n).length +
                    "</div>",
                )
                .join(""),
          )
        : "") +
      "</div>",
  );
}
function searchBind() {
  if ($("#search"))
    $("#search").oninput = (e) => {
      q = e.target.value;
      current = 0;
      selected = 0;
      const pos = e.target.selectionStart;
      special();
      $("#search").focus();
      $("#search").setSelectionRange(pos, pos);
    };
  for (const id of ["category", "block", "ageFilter", "period"])
    if ($("#" + id))
      $("#" + id).onchange = (e) => {
        const v = e.target.value;
        if (id === "category") category = v;
        if (id === "block") block = v;
        if (id === "ageFilter") ageFilter = v;
        if (id === "period") period = v;
        selected = current = 0;
        special();
      };
}
function pager(a) {
  current = Math.max(0, Math.min(current, Math.ceil(a.length / 15) - 1));
  return a.slice(current * 15, current * 15 + 15);
}
function pages(a) {
  return a.length <= 15
    ? ""
    : '<div class="pages">' +
        cmd("back", "← Sebelumnya") +
        (current + 1) +
        " / " +
        Math.ceil(a.length / 15) +
        cmd("forward", "Berikutnya →") +
        "</div>";
}
function csv(headers, rows) {
  exportHeaders = headers;
  exportRows = rows;
  return cmd("download", I("Download") + " Unduh CSV");
}
function download() {
  const data = [exportHeaders, ...exportRows]
    .map((a) =>
      a
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^\s*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + data], { type: "text/csv" }),
  );
  a.download = "CONTOH-Bellagio-" + page + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const blocks = () =>
  choose(
    "block",
    "Semua blok",
    d.blok.map((b) => [b.id, b.nama]),
    block,
  );
function population() {
  const live = residents(),
    kk = new Map(),
    occupied = new Set(live.map((x) => +x.rumah_id));
  live.forEach((r) => {
    if (r.kk) {
      if (!kk.has(r.kk)) kk.set(r.kk, []);
      kk.get(r.kk).push(r);
    }
  });
  const age = (r) => {
    let b = r.tanggal_lahir;
    return (
      +now().slice(0, 4) -
      +b.slice(0, 4) -
      (now().slice(5) < b.slice(5) ? 1 : 0)
    );
  };
  const stage = (r) =>
    age(r) < 5
      ? "Balita"
      : age(r) < 13
        ? "Anak"
        : age(r) < 18
          ? "Remaja"
          : age(r) < 60
            ? "Dewasa"
            : "Lansia";
  const t = tab || "all",
    group = t === "review" ? review() : d.warga;
  let a = group
    .slice()
    .reverse()
    .filter((r) => {
      let u = get("rumah", r.rumah_id);
      return (
        (!category ||
          (category === "Wafat"
            ? r.tanggal_wafat
            : category === "Aktif"
              ? live.includes(r)
              : r.verifikasi === category)) &&
        (!ageFilter || stage(r) === ageFilter) &&
        (!block || u?.blok_id == block) &&
        matches(full(r), r.kk, r.nik, u?.nama, get("blok", u?.blok_id)?.nama)
      );
    });
  const fields = (r) => [
    full(r),
    mask(r.nik),
    age(r),
    +r.kelamin ? "L" : "P",
    value("warga", "rumah_id", r),
    mask(r.kk),
    r.verifikasi || "Terverifikasi",
  ];
  const heads = ["Nama", "NIK", "Umur", "L/P", "Rumah", "KK", "Status"];
  const men = live.filter((x) => +x.kelamin).length;
  html(
    stats([
      [
        "Warga aktif",
        live.length,
        men + " laki-laki · " + (live.length - men) + " perempuan",
      ],
      ["Kartu keluarga", kk.size, "Nomor KK terisi"],
      [
        "Rumah dihuni",
        occupied.size + " / " + d.rumah.length,
        d.rumah.length - occupied.size + " kosong",
      ],
      ["Perlu review", review().length, "Menunggu persetujuan"],
    ]) +
      tabs(
        [
          ["all", "Warga", d.warga.length],
          ["kk", "Kartu keluarga", kk.size],
          ["houses", "Rumah", d.rumah.length],
          ["review", "Perlu review", review().length],
        ],
        t,
      ) +
      "<article>" +
      (t === "kk"
        ? '<div class="tools">' +
          find("Cari nama atau KK") +
          btn("hubungan_keluarga", "Hubungan keluarga") +
          "</div>" +
          table(
            ["Nomor KK", "Kepala keluarga", "Anggota aktif"],
            [...kk]
              .filter(([n, g]) => matches(n, ...g.map(full)))
              .map(([n, g]) => [
                mask(n),
                h(full(g.find((r) => +r.status_kepala_keluarga))),
                h(g.map(full).join(", ")),
              ]),
          )
        : '<div class="tools">' +
          find("Nama, NIK, KK atau blok") +
          blocks() +
          choose(
            "category",
            "Semua status",
            ["Aktif", "Menunggu", "Ditolak", "Wafat"].map((v) => [v, v]),
            category,
          ) +
          choose(
            "ageFilter",
            "Semua usia",
            ["Balita", "Anak", "Remaja", "Dewasa", "Lansia"].map((v) => [v, v]),
            ageFilter,
          ) +
          csv(heads, a.map(fields)) +
          add("warga", "Tambah warga") +
          "</div>" +
          table(
            ["Warga", "Umur", "Rumah & KK", "Status", "Diinput", "Aksi"],
            pager(a).map((r) => {
              const x = fields(r);
              return [
                '<div class="person">' +
                  initials(x[0]) +
                  "<div>" +
                  h(x[0]) +
                  "<p>NIK " +
                  h(x[1]) +
                  "</p></div></div>",
                x[2] + " th · " + x[3],
                h(x[4]) + "<p>KK " + h(x[5]) + "</p>",
                tag(r.tanggal_wafat ? "Wafat" : x[6]),
                h(r.diinput || "—") + "<p>" + h(r.masuk || "") + "</p>",
                (x[6] === "Menunggu" ? cmd("approve", "Setujui", r.id) : "") +
                  actions("warga", r.id),
              ];
            }),
          ) +
          pages(a)) +
      "</article>",
  );
}
function announcements() {
  const state = (x) =>
    x.status === "Draf"
      ? "Draf"
      : x.status === "Arsip" || (x.akhir && x.akhir < now())
        ? "Arsip"
        : x.tayang > now()
          ? "Terjadwal"
          : "Aktif";
  const active = tab || "Aktif",
    rows = d.pengumuman
      .filter(
        (x) =>
          state(x) === active &&
          matches(x.judul, x.isi) &&
          (!category || x.kategori === category),
      )
      .sort((a, b) => b.semat - a.semat || b.tayang.localeCompare(a.tayang));
  html(
    tabs(
      ["Aktif", "Draf", "Terjadwal", "Arsip"].map((v) => [
        v,
        v,
        d.pengumuman.filter((x) => state(x) === v).length,
      ]),
      active,
    ) +
      '<article><div class="row"><h3>Pengumuman ' +
      active.toLowerCase() +
      "</h3>" +
      add(page, "Buat pengumuman") +
      '</div><div class="tools">' +
      find("Cari judul atau isi…") +
      choose(
        "category",
        "Semua kategori",
        schema.pengumuman.kategori[0].split("|").map((v) => [v, v]),
        category,
      ) +
      "</div>" +
      (rows
        .map(
          (x) =>
            '<div class="line"><span class="badge">' +
            I("Megaphone") +
            "</span><div>" +
            tag(x.kategori) +
            (+x.semat ? " · Disematkan" : "") +
            (active === "Aktif" &&
            Date.parse(now()) - Date.parse(x.tayang) < 604800000
              ? " · Baru"
              : "") +
            "<h4>" +
            h(x.judul) +
            '</h4><div class="text">' +
            h(x.isi) +
            "</div><p>" +
            h(x.penulis || "Pengurus") +
            " · " +
            h(x.tayang) +
            " — " +
            h(x.akhir || "Tanpa batas") +
            '</p><div class="reads">' +
            (active === "Aktif"
              ? "Dibaca " +
                d.pembaca.filter((r) => r.pengumuman_id == x.id).length +
                " pengurus " +
                (d.pembaca.some(
                  (r) => r.pengumuman_id == x.id && r.nama === seed.actor,
                )
                  ? tag("Sudah dibaca")
                  : cmd("read", "Tandai dibaca", x.id))
              : "") +
            "</div></div>" +
            actions(page, x.id) +
            "</div>",
        )
        .join("") || empty) +
      "</article>",
  );
}
function service() {
  const letter = page === "surat",
    closed = (x) => ["Diambil", "Ditolak", "Selesai"].includes(x.status);
  const rows = d[page]
    .slice()
    .reverse()
    .filter(
      (x) =>
        matches(x.nomor, x.judul, x.jenis, who(x.warga_id), x.isi) &&
        (!category || x.kategori === category),
    )
    .sort((a, b) => closed(a) - closed(b));
  const x = rows.find((r) => r.id == selected) || rows[0];
  selected = x?.id || 0;
  function queuePart(a, l) {
    return (
      "<h4>" +
      l +
      " · " +
      a.length +
      "</h4>" +
      a
        .map(
          (r) =>
            '<button class="ticket ' +
            (r === x ? "picked" : "") +
            '" data-cmd="select" data-id="' +
            r.id +
            '"><span class="badge">' +
            I(letter ? "FileText" : "MessageCircle") +
            "</span><div>" +
            h(letter ? who(r.warga_id) : r.judul) +
            "<p>" +
            h(letter ? r.jenis : who(r.warga_id)) +
            "</p><p>" +
            h(r.status) +
            " · " +
            h(r.tanggal) +
            "</p></div></button>",
        )
        .join("")
    );
  }
  const content = !x
    ? empty
    : '<div class="row"><h3>' +
      h(x.jenis || x.judul) +
      "</h3>" +
      tag(x.status) +
      "</div><p>" +
      h(who(x.warga_id)) +
      " · " +
      h(x.tanggal) +
      "</p>" +
      (letter
        ? '<div class="number">Nomor surat<h2>' +
          h(x.nomor || "Belum terbit") +
          "</h2>" +
          (x.nomor ? cmd("copy", "Salin nomor") : "") +
          '</div><div class="split"><div><h4>Perjalanan surat</h4>' +
          [
            ["Diajukan", x.tanggal],
            ["Disetujui", x.disetujui],
            ["Diambil", x.diambil],
          ]
            .map(
              ([s, v]) =>
                '<div class="line">' +
                I(v ? "CircleCheck" : "Clock3") +
                s +
                "<p>" +
                h(v || "—") +
                "</p></div>",
            )
            .join("") +
          '</div><div><h4>Keperluan</h4><div class="text">' +
          h(x.keperluan) +
          "</div><p>WA · " +
          h(x.whatsapp || "—") +
          "</p><p>" +
          h(get("warga", x.warga_id)?.pekerjaan || "") +
          "</p></div></div>" +
          (x.status === "Diajukan"
            ? cmd("advance", "Setujui dan beri nomor", x.id, "primary")
            : x.status === "Disetujui"
              ? cmd("advance", "Tandai diambil", x.id, "primary")
              : "") +
          (x.nomor ? cmd("print", I("Printer") + " Cetak ringkasan") : "")
        : '<div class="message">' +
          h(x.isi) +
          "</div>" +
          d.balasan
            .filter((r) => r.aduan_id == x.id)
            .map(
              (r) =>
                '<div class="message reply">' +
                h(r.isi) +
                "<p>" +
                h(r.petugas) +
                " · " +
                h(r.tanggal) +
                "</p></div>",
            )
            .join("") +
          (closed(x)
            ? ""
            : add("balasan", "Balas", { aduan_id: x.id }) +
              cmd("resolve", "Selesaikan", x.id))) +
      actions(page, x.id);
  html(
    '<div class="row"><p>' +
      (letter
        ? "Permohonan dan riwayat pengambilan surat."
        : "Laporan internal untuk tim pengurus.") +
      "</p>" +
      add(page, letter ? "Catat permohonan" : "Catat laporan") +
      '</div><div class="queue"><article>' +
      find("Cari nama, judul, nomor…") +
      (letter
        ? ""
        : choose(
            "category",
            "Semua kategori",
            schema.aduan.kategori[0].split("|").map((v) => [v, v]),
            category,
          )) +
      queuePart(
        rows.filter((r) => !closed(r)),
        letter ? "Perlu dikerjakan" : "Terbuka",
      ) +
      queuePart(rows.filter(closed), "Selesai") +
      '</article><article class="detail">' +
      content +
      "</article></div>",
  );
}
function bills(p) {
  if (!p) return [];
  const t = get("tipe_iuran", p.tipe_iuran_id);
  if (!t) return [];
  return d.rumah
    .filter((r) => r.rt_id == t.rt_id)
    .map((r) => {
      const all = d.iuran.filter(
          (x) => x.periode_id == p.id && x.rumah_id == r.id,
        ),
        paid = totalOf(all.filter(approved)),
        left = Math.max(0, t.nominal - paid);
      return {
        p,
        r,
        paid,
        left,
        target: +t.nominal,
        status: !left
          ? "Lunas"
          : all.some((x) => x.status === "Menunggu")
            ? "Menunggu"
            : paid
              ? "Sebagian"
              : "Belum bayar",
        resident: full(residents().find((x) => x.rumah_id == r.id)),
      };
    });
}
function fees() {
  const ps = d.periode
    .slice()
    .sort(
      (a, b) => b.tanggal_mulai.localeCompare(a.tanggal_mulai) || b.id - a.id,
    );
  const p = get("periode", period) || ps[0],
    a = bills(p),
    debt = ps
      .filter((x) => x.tanggal_mulai < p?.tanggal_mulai)
      .flatMap(bills)
      .filter((x) => x.left),
    pending = d.iuran.filter((x) => x.status === "Menunggu"),
    sum = (r, k) => r.reduce((n, x) => n + x[k], 0);
  const t = tab || "pay",
    all = (t === "debt" ? debt : a).filter(
      (x) =>
        (!block || x.r.blok_id == block) &&
        (!category || x.status === category) &&
        matches(x.resident, x.r.nama, x.p.nama),
    );
  html(
    stats([
      ["Terkumpul", money(sum(a, "paid")), p?.nama || "—"],
      [
        "Rumah lunas",
        a.filter((x) => !x.left).length + " / " + a.length,
        "Termasuk cicilan selesai",
      ],
      ["Menunggu verifikasi", pending.length, "Semua periode"],
      ["Tunggakan", money(sum(debt, "left")), "Sebelum periode pilihan"],
    ]) +
      tabs(
        [
          ["pay", "Tagihan"],
          ["debt", "Tunggakan", debt.length],
          ["verify", "Verifikasi", pending.length],
          ["history", "Pembayaran"],
          ["settings", "Pengaturan"],
        ],
        t,
      ) +
      '<article id="fees"></article>',
  );
  if (t === "history") {
    const top = $("#content").innerHTML;
    list();
    $("#content").insertAdjacentHTML("afterbegin", top);
    $("#fees").remove();
    return;
  }
  $("#fees").innerHTML =
    t === "settings"
      ? btn("periode", "Atur periode") +
        btn("tipe_iuran", "Jenis & tarif") +
        btn("tipe_periode", "Tipe periode")
      : t === "verify"
        ? table(
            ["Periode", "Rumah", "Nominal", "Verifikasi"],
            pending.map((r) => [
              h(value("iuran", "periode_id", r)),
              h(value("iuran", "rumah_id", r)),
              money(r.nominal),
              cmd("verify", "Setujui", r.id) + cmd("reject", "Tolak", r.id),
            ]),
          )
        : '<div class="tools">' +
          choose(
            "period",
            "Periode terbaru",
            ps.map((r) => [r.id, r.nama]),
            period,
          ) +
          add("iuran", "Catat pembayaran", { periode_id: p?.id }) +
          csv(
            [
              "Periode",
              "Rumah",
              "Penghuni",
              "Tagihan",
              "Dibayar",
              "Sisa",
              "Status",
            ],
            all.map((x) => [
              x.p.nama,
              x.r.nama,
              x.resident,
              x.target,
              x.paid,
              x.left,
              x.status,
            ]),
          ) +
          '</div><div class="row"><strong>' +
          h(get("tipe_iuran", p?.tipe_iuran_id)?.nama || "Pilih periode") +
          "</strong>" +
          money(sum(a, "paid")) +
          " / " +
          money(sum(a, "target")) +
          '</div><progress max="' +
          (sum(a, "target") || 1) +
          '" value="' +
          sum(a, "paid") +
          '"></progress><div class="tools">' +
          find("Cari rumah, periode, penghuni…") +
          blocks() +
          choose(
            "category",
            "Semua status",
            ["Lunas", "Menunggu", "Sebagian", "Belum bayar"].map((v) => [v, v]),
            category,
          ) +
          "</div>" +
          table(
            ["Rumah", "Penghuni", "Periode", "Status", "Dibayar", "Sisa", ""],
            pager(all).map((x) => [
              h(x.r.nama),
              h(x.resident),
              h(x.p.nama),
              tag(x.status),
              money(x.paid),
              money(x.left),
              x.left && x.status !== "Menunggu"
                ? add("iuran", "Catat", {
                    rumah_id: x.r.id,
                    periode_id: x.p.id,
                    nominal: x.left,
                  })
                : "",
            ]),
          ) +
          pages(all);
}
function info() {
  const rows = d.pengurus_rt
    .concat(d.pengurus_rw)
    .filter((x) =>
      matches(
        who(x.warga_id),
        value(
          x.rt_id ? "pengurus_rt" : "pengurus_rw",
          x.rt_id ? "jabatan_rt_id" : "jabatan_rw_id",
          x,
        ),
      ),
    );
  const active = (r) =>
    r.tanggal_mulai <= now() &&
    (!r.tanggal_berakhir || r.tanggal_berakhir >= now());
  html(
    tabs(
      [
        ["struktur", "Struktur organisasi"],
        ["aturan", "Tata tertib lingkungan"],
      ],
      tab || "struktur",
    ) +
      "<article>" +
      (tab === "aturan"
        ? btn("aturan", "Kelola tata tertib") +
          d.aturan
            .filter((x) => x.status === "Aktif")
            .map((r) => "<h4>" + h(r.judul) + "</h4><p>" + h(r.isi) + "</p>")
            .join("")
        : '<h3>Susunan pengurus</h3><div class="tools">' +
          find("Cari nama atau jabatan…") +
          btn("pengurus_rt", "Pengurus RT") +
          btn("pengurus_rw", "Pengurus RW") +
          "</div><p>" +
          rows.filter(active).length +
          " aktif · " +
          rows.filter((x) => !active(x)).length +
          " nonaktif</p>" +
          rows
            .map((r) => {
              const phone = (r.whatsapp || "")
                .replace(/\D/g, "")
                .replace(/^0/, "62");
              return (
                '<div class="line">' +
                initials(who(r.warga_id)) +
                "<div>" +
                h(who(r.warga_id)) +
                " · " +
                h(
                  value(
                    r.rt_id ? "pengurus_rt" : "pengurus_rw",
                    r.rt_id ? "jabatan_rt_id" : "jabatan_rw_id",
                    r,
                  ),
                ) +
                " " +
                tag(active(r) ? "Aktif" : "Arsip") +
                "<p>" +
                h(r.tanggal_mulai) +
                " — " +
                h(r.tanggal_berakhir || "Sekarang") +
                "</p></div>" +
                (phone && !offline
                  ? '<a href="https://wa.me/' +
                    phone +
                    '" target="_blank" rel="noopener">WhatsApp ↗</a>'
                  : "") +
                "</div>"
              );
            })
            .join("")) +
      "</article>",
  );
}
function special() {
  if (page === "langganan" && admin) {
    list();
    $("#content").insertAdjacentHTML(
      "afterbegin",
      "<article><h3>Langganan operasional RT</h3><p>Catat paket internet, hosting dan layanan lain. Pengingat dicatat manual, tanpa penagihan otomatis.</p></article>",
    );
    return true;
  }

  if (!admin && ["akun", "logrt", "pengaturan", "langganan"].includes(page)) {
    html(empty);
    return true;
  }
  if (page === "warga") population();
  else if (page === "pengumuman") announcements();
  else if (["surat", "aduan"].includes(page)) service();
  else if (page === "iuran") fees();
  else if (page === "info") info();
  else if (page === "laporan")
    html(
      '<article><h3>Ekspor laporan</h3><p>Pilih modul untuk memfilter data dan mengunduh CSV. Nomor identitas disamarkan.</p><div class="master">' +
        [
          "warga",
          "rumah",
          "iuran",
          "kas",
          "kegiatan",
          "pengurus_rt",
          "pengurus_rw",
          "periode",
        ]
          .map((k) => btn(k, label(k)))
          .join("") +
        "</div>" +
        cmd("print", "Cetak laporan ringkas") +
        "</article>" +
        stats([
          ["Penduduk", residents().length, "Aktif"],
          [
            "Total iuran",
            money(totalOf(d.iuran.filter(approved))),
            "Disetujui",
          ],
          ["Surat", d.surat.length, "Permohonan"],
          ["Pengaduan", d.aduan.length, "Semua status"],
        ]),
    );
  else if (page === "panduan")
    html(
      "<article><h3>Panduan Bellagio</h3>" +
        [
          [
            "Mulai pendataan",
            "Isi RW, RT, blok, rumah, lalu warga. Gunakan nomor KK yang sama untuk satu keluarga.",
          ],
          [
            "Verifikasi",
            "Periksa warga baru melalui Perlu review. Pembayaran menunggu tidak dihitung sampai disetujui.",
          ],
          [
            "Kas dan tagihan",
            "Atur tarif dan periode. Iuran disetujui otomatis masuk saldo kas. Jangan mencatatnya lagi sebagai pemasukan manual.",
          ],
          [
            "Layanan",
            "Buka permohonan untuk menyetujui dan mencatat pengambilan. Pilih aduan untuk membalas dan menutup laporan.",
          ],
          [
            "Privasi",
            "Jangan masukkan identitas asli pada demo. Akses data lengkap hanya untuk tim internal.",
          ],
        ]
          .map(
            ([a, b]) =>
              "<details><summary>" + a + "</summary><p>" + b + "</p></details>",
          )
          .join("") +
        "</article>",
    );
  else if (page === "logrt") {
    html(
      "<article>" +
        find("Cari aktivitas atau pengguna") +
        table(
          ["Waktu", "Pengguna", "Aktivitas"],
          d.logrt
            .slice()
            .reverse()
            .filter((x) => matches(x.aktivitas, x.pelaku))
            .map((x) => [h(x.waktu), h(x.pelaku), h(x.aktivitas)]),
        ) +
        "</article>",
    );
  } else if (page === "kas") {
    list();
    const cash = totalOf(d.kas.filter((x) => x.jenis === "Masuk")),
      expenses = totalOf(d.kas.filter((x) => x.jenis === "Keluar")),
      paid = totalOf(d.iuran.filter(approved));
    $("#content").insertAdjacentHTML(
      "afterbegin",
      stats([
        ["Iuran", money(paid), "Otomatis · terverifikasi"],
        ["Masuk lainnya", money(cash), "Manual"],
        ["Pengeluaran", money(expenses), "Manual"],
        ["Saldo kas", money(paid + cash - expenses), "Seluruh periode"],
      ]) + "<h3>Transaksi di luar iuran</h3>",
    );
  } else if (page === "akun") {
    list();
    $("#content").insertAdjacentHTML(
      "afterbegin",
      "<article><b>admin · Administrator utama</b><p>" +
        (offline
          ? "Simulasi pengguna tanpa sandi."
          : "Pengurus dapat mengelola data. Petugas hanya dapat membaca data operasional.") +
        "</p></article>",
    );
  } else return false;
  searchBind();
  return true;
}
async function command(a) {
  const id = a.id,
    c = a.cmd;
  if (c === "install") {
    if (installation) {
      await installation.prompt();
      installation = null;
    } else
      modal(
        "Pasang pintasan Bellagio",
        "<p>Buka alamat halaman di browser. Gunakan menu Instal aplikasi atau Tambahkan ke layar utama bila tersedia. Portal server tetap memerlukan koneksi.</p>",
        "Tutup",
        () => dialog.close(),
      );
    return;
  }
  if (c === "read")
    return save("pembaca", 0, {
      pengumuman_id: id,
      nama: seed.actor,
      tanggal: now(),
    });
  if (c === "ask") {
    modal(
      "Tanya Bellagio",
      '<p>Pencarian lokal · Pilih topik atau ketik kata kunci.</p><input placeholder="Contoh: saldo kas" id="ask"><div id="answer"></div>',
      "Tutup",
      () => dialog.close(),
    );
    const map = [
      [
        "warga penduduk",
        residents().length +
          " warga aktif, " +
          review().length +
          " perlu review.",
        "warga",
      ],
      [
        "kas saldo",
        money(
          totalOf(d.iuran.filter(approved)) +
            totalOf(d.kas.filter((x) => x.jenis === "Masuk")) -
            totalOf(d.kas.filter((x) => x.jenis === "Keluar")),
        ),
        "kas",
      ],
      [
        "iuran bayar",
        d.iuran.filter((x) => x.status === "Menunggu").length +
          " pembayaran menunggu verifikasi.",
        "iuran",
      ],
      ["surat", queue().length + " permohonan baru.", "surat"],
      ["aduan laporan", tickets().length + " aduan baru.", "aduan"],
    ];
    $("#ask").oninput = () => {
      $("#answer").innerHTML =
        map
          .filter((a) =>
            $("#ask")
              .value.toLowerCase()
              .split(/\s+/)
              .some((x) => a[0].includes(x)),
          )
          .map(
            (a) =>
              '<div class="line">' + btn(a[2], label(a[2])) + a[1] + "</div>",
          )
          .join("") || empty;
    };
    $("#ask").oninput();
    return;
  }
  if (c === "theme") {
    document.body.classList.toggle("dark");
    // Theme is temporary too.
    render();
    return;
  }
  if (c === "alerts") {
    modal(
      "Perlu perhatian",
      btn("warga", review().length + " warga menunggu") +
        btn("surat", queue().length + " permohonan") +
        btn("aduan", tickets().length + " laporan baru"),
      "Tutup",
      () => dialog.close(),
    );
    return;
  }
  if (c === "download") return download();
  if (c === "print") return window.print();
  if (c === "copy") {
    const n = get("surat", selected).nomor;
    try {
      await navigator.clipboard.writeText(n);
      msg("Nomor disalin");
    } catch {
      prompt("Salin nomor", n);
    }
    return;
  }
  if (c === "profile") {
    profile = id;
    render();
    return;
  }
  if (c === "select") selected = id;
  if (c === "tab") {
    if (id === "houses") {
      location.hash = "rumah";
      return;
    }
    tab = id;
    current = selected = 0;
    category = q = ageFilter = block = "";
  }
  if (c === "back" || c === "forward") current += c === "forward" ? 1 : -1;
  const k = {
    approve: "warga",
    resolve: "aduan",
    verify: "iuran",
    reject: "iuran",
    advance: "surat",
  }[c];
  if (k) {
    const r = { ...get(k, id) };
    if (k === "warga") r.verifikasi = "Terverifikasi";
    if (k === "iuran") r.status = c === "verify" ? "Disetujui" : "Ditolak";
    if (k === "aduan") r.status = "Selesai";
    if (k === "surat") {
      if (r.status === "Diajukan") {
        r.status = "Disetujui";
        r.disetujui = now();
        r.nomor =
          r.nomor ||
          String(r.id).padStart(3, "0") +
            "/" +
            (d.pengaturan[0]?.format_nomor || "RT") +
            "/" +
            now().slice(0, 4);
      } else {
        r.status = "Diambil";
        r.diambil = now();
      }
    }
    return modal(
      "Konfirmasi perubahan",
      "<p>" +
        h(label(k)) +
        " #" +
        id +
        " · " +
        h(r.verifikasi || r.status) +
        " " +
        h(r.nomor || "") +
        "</p>",
      "Konfirmasi",
      () => save(k, id, r),
    );
  }
  special();
}

route();
