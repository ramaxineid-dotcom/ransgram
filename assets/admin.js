"use strict";

/* ============================================================
   RansGram Admin — Info Update (dashboard di /nsy)
   Password admin TIDAK ada di file ini. Login dicek backend
   Vercel (api/admin-login.js) dari env ADMIN_PASSWORD, sesi
   memakai token bertanda tangan (env SESSION_SECRET bila ada).
   Baca data: REST Firebase publik /updateInfo.
   Tulis data: lewat backend api/admin-data.js (pakai token sesi).
   Cara isi env: baca README.txt.
   ============================================================ */
const DB_URL = "https://ransgram-default-rtdb.asia-southeast1.firebasedatabase.app";
const TOKEN_KEY = "ransgramAdminToken";

/* ---------- Elemen ---------- */
const $ = (id) => document.getElementById(id);
const loginView = $("loginView"), dashboardView = $("dashboardView");
const currentBox = $("currentBox"), historyBox = $("historyBox");
const connStatus = $("connStatus"), toastEl = $("toast");

let currentInfo = null;      // isi /updateInfo/current
let historyMap = {};         // isi /updateInfo/history
let editingId = null;        // id yang sedang diedit, null = buat baru
let previewDownloadUrl = "";
let confirmAction = null;
let toastTimer = null;

/* ---------- Util ---------- */
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmtDate(ts) {
  if (!ts) return "-";
  try {
    return new Date(ts).toLocaleString("id-ID", {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }) + " WIB";
  } catch (e) { return "-"; }
}
function notesOf(info) {
  if (!info) return [];
  if (Array.isArray(info.notes)) return info.notes.filter(Boolean);
  if (typeof info.notes === "string") return info.notes.split("\n").map(s => s.trim()).filter(Boolean);
  return [];
}
function toast(msg, isError) {
  toastEl.textContent = msg;
  toastEl.className = "toast" + (isError ? " toast-error" : "");
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3600);
}
function setConn(text, cls) {
  connStatus.textContent = text;
  connStatus.className = "pill " + cls;
}

/* ---------- Baca Firebase (publik) + tulis lewat backend ---------- */
async function dbGet(path) {
  const res = await fetch(DB_URL + path + ".json", { cache: "no-store" });
  if (!res.ok) throw new Error("Firebase error " + res.status + " saat membaca data.");
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
function sessionToken() { return sessionStorage.getItem(TOKEN_KEY) || ""; }
async function adminWrite(payload) {
  const res = await fetch("/api/admin-data", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + sessionToken()
    },
    body: JSON.stringify(payload)
  });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok || !data || data.ok !== true) {
    if (res.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      dashboardView.hidden = true;
      loginView.hidden = false;
      throw new Error("Sesi habis, login lagi ya.");
    }
    throw new Error((data && data.error) || ("Backend error " + res.status + ". Cek env di Vercel (README.txt)."));
  }
  return data;
}

/* ---------- Muat data ---------- */
async function loadData(showToast) {
  setConn("Menghubungkan…", "pill-wait");
  try {
    const data = await dbGet("/updateInfo");
    currentInfo = (data && data.current) ? data.current : null;
    historyMap = (data && data.history && typeof data.history === "object") ? data.history : {};
    setConn("Terhubung ke Firebase", "pill-green");
    renderAll();
    if (showToast) toast("Data terbaru sudah dimuat.");
  } catch (err) {
    setConn("Gagal terhubung", "pill-coral");
    currentBox.innerHTML = '<div class="empty-box">' + esc(err.message) + "</div>";
    historyBox.innerHTML = '<div class="empty-box">Riwayat tidak bisa dimuat.</div>';
    toast(err.message, true);
  }
}

/* ---------- Render ---------- */
function statusPills(info, isCurrent) {
  let html = "";
  if (isCurrent) html += '<span class="pill pill-blue">Info saat ini</span>';
  html += info.active
    ? '<span class="pill pill-green">Aktif</span>'
    : '<span class="pill pill-off">Nonaktif</span>';
  if (info.force) html += '<span class="pill pill-coral">Paksa update</span>';
  html += '<span class="pill pill-purple">v' + esc(info.version || "-") +
          " · code " + esc(info.versionCode == null ? "-" : info.versionCode) + "</span>";
  return html;
}
function infoBodyHtml(info) {
  const notes = notesOf(info);
  return '<h3 class="info-title">' + esc(info.title || "(Tanpa judul)") + "</h3>" +
    '<p class="info-meta">Terakhir diubah: ' + esc(fmtDate(info.updatedAt || info.createdAt)) + "</p>" +
    (notes.length
      ? '<ul class="notes-list">' + notes.map(n => "<li>" + esc(n) + "</li>").join("") + "</ul>"
      : '<p class="info-meta">Belum ada poin "apa yang baru".</p>') +
    (info.downloadUrl
      ? '<p class="info-meta">Link download: <a class="download-link" href="' + esc(info.downloadUrl) +
        '" target="_blank" rel="noopener noreferrer">' + esc(info.downloadUrl) + "</a></p>"
      : "");
}
function renderCurrent() {
  if (!currentInfo) {
    currentBox.innerHTML = '<div class="empty-box">Belum ada info update.<br>Buat yang pertama lewat form di bawah ya.</div>';
    return;
  }
  const info = currentInfo;
  currentBox.innerHTML =
    '<div class="info-top">' + statusPills(info, true) + "</div>" +
    infoBodyHtml(info) +
    '<div class="info-actions">' +
      '<button class="btn btn-soft btn-small" data-act="preview" data-id="' + esc(info.id || "") + '">Preview popup</button>' +
      '<button class="btn btn-soft btn-small" data-act="preview-web" data-id="' + esc(info.id || "") + '">Preview web</button>' +
      '<button class="btn btn-ghost btn-small" data-act="edit" data-id="' + esc(info.id || "") + '">Edit</button>' +
      (info.active
        ? '<button class="btn btn-ghost btn-small" data-act="deactivate" data-id="' + esc(info.id || "") + '">Nonaktifkan</button>'
        : '<button class="btn btn-green btn-small" data-act="activate" data-id="' + esc(info.id || "") + '">Aktifkan</button>') +
      '<button class="btn btn-danger btn-small" data-act="delete" data-id="' + esc(info.id || "") + '">Hapus</button>' +
    "</div>";
}
function historyList() {
  return Object.keys(historyMap)
    .map(id => Object.assign({}, historyMap[id], { id: historyMap[id].id || id }))
    .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}
function renderHistory() {
  const q = $("historySearch").value.trim().toLowerCase();
  const all = historyList();
  const list = q
    ? all.filter(i => ((i.title || "") + " " + (i.version || "")).toLowerCase().includes(q))
    : all;
  $("historyCount").textContent = all.length + " info";
  if (!all.length) {
    historyBox.innerHTML = '<div class="empty-box">Riwayat masih kosong. Info yang kamu simpan akan muncul di sini.</div>';
    return;
  }
  if (!list.length) {
    historyBox.innerHTML = '<div class="empty-box">Tidak ada riwayat yang cocok dengan pencarian.</div>';
    return;
  }
  historyBox.innerHTML = list.map(info => {
    const isCurrent = !!(currentInfo && currentInfo.id && currentInfo.id === info.id);
    return '<article class="history-item' + (isCurrent ? " is-current" : "") + '">' +
      '<div class="info-top">' + statusPills(info, isCurrent) + "</div>" +
      infoBodyHtml(info) +
      '<div class="info-actions">' +
        '<button class="btn btn-soft btn-small" data-act="preview" data-id="' + esc(info.id) + '">Preview</button>' +
        '<button class="btn btn-soft btn-small" data-act="preview-web" data-id="' + esc(info.id) + '">Preview web</button>' +
        (isCurrent
          ? (info.active
              ? '<button class="btn btn-ghost btn-small" data-act="deactivate" data-id="' + esc(info.id) + '">Nonaktifkan</button>'
              : '<button class="btn btn-green btn-small" data-act="activate" data-id="' + esc(info.id) + '">Aktifkan</button>')
          : '<button class="btn btn-green btn-small" data-act="activate" data-id="' + esc(info.id) + '">Jadikan aktif</button>') +
        '<button class="btn btn-ghost btn-small" data-act="edit" data-id="' + esc(info.id) + '">Edit</button>' +
        '<button class="btn btn-danger btn-small" data-act="delete" data-id="' + esc(info.id) + '">Hapus</button>' +
      "</div></article>";
  }).join("");
}
function renderStats() {
  $("statStatus").textContent = !currentInfo ? "Belum ada" : (currentInfo.active ? "Aktif" : "Nonaktif");
  $("statVersion").textContent = currentInfo ? ("v" + (currentInfo.version || "-")) : "—";
  $("statHistory").textContent = String(Object.keys(historyMap).length);
}
function renderAll() { renderCurrent(); renderHistory(); renderStats(); }

/* ---------- Form ---------- */
function readForm() {
  return {
    title: $("fTitle").value.trim(),
    version: $("fVersion").value.trim(),
    versionCode: parseInt($("fVersionCode").value, 10),
    notes: $("fNotes").value.split("\n").map(s => s.trim()).filter(Boolean),
    downloadUrl: $("fDownloadUrl").value.trim(),
    active: $("fActive").checked,
    force: $("fForce").checked
  };
}
function validateForm(v) {
  if (!v.title) return "Judul wajib diisi.";
  if (!v.version) return "Versi wajib diisi, contoh 1.2.0.";
  if (!Number.isInteger(v.versionCode) || v.versionCode < 1) return "Version code wajib angka bulat, contoh 120.";
  if (!v.notes.length) return "Isi minimal satu poin di Apa yang baru.";
  if (!/^https?:\/\/\S+$/i.test(v.downloadUrl)) return "Link download wajib diawali http:// atau https://.";
  return "";
}
function fillForm(info) {
  $("fTitle").value = info.title || "";
  $("fVersion").value = info.version || "";
  $("fVersionCode").value = info.versionCode == null ? "" : info.versionCode;
  $("fNotes").value = notesOf(info).join("\n");
  $("fDownloadUrl").value = info.downloadUrl || "";
  $("fActive").checked = !!info.active;
  $("fForce").checked = !!info.force;
}
function resetForm() {
  editingId = null;
  $("infoForm").reset();
  $("fActive").checked = true;
  $("formTitle").textContent = "Buat info update baru";
  $("editBadge").hidden = true;
  $("formError").hidden = true;
  $("saveBtn").textContent = "Simpan & jadikan info saat ini";
}
function startEdit(info) {
  editingId = info.id || null;
  fillForm(info);
  $("formTitle").textContent = "Edit info update";
  $("editBadge").hidden = false;
  $("saveBtn").textContent = "Simpan perubahan";
  document.getElementById("form-info").scrollIntoView({ behavior: "smooth", block: "start" });
  $("fTitle").focus({ preventScroll: true });
}

async function saveInfo(event) {
  event.preventDefault();
  const v = readForm();
  const problem = validateForm(v);
  const errBox = $("formError");
  if (problem) { errBox.textContent = problem; errBox.hidden = false; return; }
  errBox.hidden = true;

  const now = Date.now();
  const old = editingId ? (historyMap[editingId] || (currentInfo && currentInfo.id === editingId ? currentInfo : null)) : null;
  const info = {
    id: editingId || ("upd_" + now.toString(36) + Math.random().toString(36).slice(2, 7)),
    title: v.title,
    version: v.version,
    versionCode: v.versionCode,
    notes: v.notes,
    downloadUrl: v.downloadUrl,
    active: v.active,
    force: v.force,
    createdAt: old && old.createdAt ? old.createdAt : now,
    updatedAt: now
  };

  const btn = $("saveBtn");
  btn.disabled = true; btn.textContent = "Menyimpan…";
  try {
    await adminWrite({ action: "save", info: info });
    historyMap[info.id] = info;
    currentInfo = info;
    renderAll();
    resetForm();
    toast(info.active
      ? "Berhasil! Info update v" + info.version + " sudah aktif."
      : "Tersimpan, tapi statusnya nonaktif jadi popup tidak muncul.");
    document.getElementById("saat-ini").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    errBox.textContent = err.message; errBox.hidden = false;
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    if (!editingId) btn.textContent = "Simpan & jadikan info saat ini";
  }
}

/* ---------- Aksi aktif / nonaktif / hapus ---------- */
function findInfo(id) {
  if (currentInfo && currentInfo.id === id) return currentInfo;
  if (historyMap[id]) return Object.assign({}, historyMap[id], { id: historyMap[id].id || id });
  return null;
}
async function setActive(info, active) {
  const updated = Object.assign({}, info, {
    notes: notesOf(info), active: active, updatedAt: Date.now()
  });
  await adminWrite({ action: "save", info: updated });
  historyMap[updated.id] = updated;
  currentInfo = updated;
  renderAll();
  toast(active
    ? "Info v" + updated.version + " sekarang aktif."
    : "Info update dinonaktifkan. Popup tidak akan muncul.");
}
async function deleteInfo(info) {
  const isCurrent = !!(currentInfo && currentInfo.id === info.id);
  await adminWrite({ action: "delete", id: info.id, isCurrent: isCurrent });
  delete historyMap[info.id];
  if (isCurrent) currentInfo = null;
  if (editingId === info.id) resetForm();
  renderAll();
  toast("Info v" + (info.version || "-") + " sudah dihapus.");
}

function askConfirm(title, text, action) {
  $("confirmTitle").textContent = title;
  $("confirmText").textContent = text;
  confirmAction = action;
  $("confirmOverlay").hidden = false;
}
$("confirmCancelBtn").addEventListener("click", () => {
  $("confirmOverlay").hidden = true; confirmAction = null;
});
$("confirmOkBtn").addEventListener("click", async () => {
  const action = confirmAction;
  $("confirmOverlay").hidden = true; confirmAction = null;
  if (!action) return;
  try { await action(); } catch (err) { toast(err.message, true); }
});

async function handleAction(act, id) {
  const info = findInfo(id);
  if (!info) { toast("Info tidak ditemukan, coba muat ulang.", true); return; }
  try {
    if (act === "preview") openPreview(info);
    else if (act === "preview-web") openPreviewWeb(info);
    else if (act === "edit") startEdit(info);
    else if (act === "activate") await setActive(info, true);
    else if (act === "deactivate") await setActive(info, false);
    else if (act === "delete") {
      askConfirm(
        "Hapus info update ini?",
        '"' + (info.title || "Info update") + '" (v' + (info.version || "-") + ") akan dihapus dari riwayat" +
          (currentInfo && currentInfo.id === info.id ? " dan dari info saat ini." : "."),
        () => deleteInfo(info)
      );
    }
  } catch (err) { toast(err.message, true); }
}
[currentBox, historyBox].forEach(box => {
  box.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (btn) handleAction(btn.dataset.act, btn.dataset.id);
  });
});

/* ---------- Preview popup ---------- */
function openPreview(info) {
  $("previewTitle").textContent = info.title || "Update RansGram Terbaru!";
  $("previewVersion").textContent = "v" + (info.version || "-") +
    (info.versionCode ? " · code " + info.versionCode : "");
  const notes = notesOf(info);
  $("previewNotes").innerHTML = notes.length
    ? notes.map(n => "<li>" + esc(n) + "</li>").join("")
    : "<li>Perbaikan dan peningkatan performa.</li>";
  $("previewForce").hidden = !info.force;
  $("previewLaterBtn").hidden = !!info.force;
  previewDownloadUrl = info.downloadUrl || "";
  $("previewOverlay").hidden = false;
}
function closePreview() { $("previewOverlay").hidden = true; }
$("previewLaterBtn").addEventListener("click", closePreview);
$("previewCloseBtn").addEventListener("click", closePreview);
$("previewOverlay").addEventListener("click", (e) => {
  if (e.target === $("previewOverlay")) closePreview();
});
$("previewUpdateBtn").addEventListener("click", () => {
  if (/^https?:\/\//i.test(previewDownloadUrl)) {
    window.open(previewDownloadUrl, "_blank", "noopener");
  } else {
    toast("Link download belum diisi dengan benar.", true);
  }
});
$("previewFormBtn").addEventListener("click", () => openPreview(readForm()));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closePreview();
    closePreviewWeb();
    $("confirmOverlay").hidden = true; confirmAction = null;
  }
});


/* ---------- Preview tampilan web download publik ---------- */
function openPreviewWeb(info) {
  const version = info.version || "-";
  $("previewWebVersion").textContent = "v" + version;
  $("previewWebTitle").textContent = "RansGram v" + version;
  $("previewWebSub").textContent = info.title || "Update RansGram";
  const url = /^https?:\/\/\S+$/i.test(info.downloadUrl || "") ? info.downloadUrl : "#";
  $("previewWebDownload").href = url;
  $("previewWebLink").textContent = info.downloadUrl ? "Tombol download ke: " + info.downloadUrl : "Link download belum diisi.";
  const notes = notesOf(info);
  $("previewWebNotes").innerHTML = notes.length
    ? notes.map(n => "<li>" + esc(n) + "</li>").join("")
    : "<li>Belum ada poin apa yang baru.</li>";
  $("previewWebOverlay").hidden = false;
}
function closePreviewWeb() { $("previewWebOverlay").hidden = true; }
$("previewWebCloseBtn").addEventListener("click", closePreviewWeb);
$("previewWebOverlay").addEventListener("click", (e) => {
  if (e.target === $("previewWebOverlay")) closePreviewWeb();
});
$("previewWebFormBtn").addEventListener("click", () => openPreviewWeb(readForm()));

/* ---------- Login lewat backend Vercel (env ADMIN_PASSWORD) ---------- */
function showDashboard() {
  loginView.hidden = true;
  dashboardView.hidden = false;
  initReveal();
  loadData(false);
}
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true; btn.textContent = "Mengecek…";
  $("loginError").hidden = true;
  try {
    const res = await fetch("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: $("loginPassword").value })
    });
    let data = null;
    try { data = await res.json(); } catch (err) {}
    if (!res.ok || !data || data.ok !== true || !data.token) {
      $("loginError").textContent = (data && data.error) || "Password salah. Coba lagi ya.";
      $("loginError").hidden = false;
      return;
    }
    sessionStorage.setItem(TOKEN_KEY, data.token);
    $("loginPassword").value = "";
    showDashboard();
  } catch (err) {
    $("loginError").textContent = "Backend login tidak terjangkau. Dashboard ini harus dibuka dari web yang sudah di-deploy ke Vercel (bukan file lokal).";
    $("loginError").hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = "Masuk";
  }
});
$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(TOKEN_KEY);
  dashboardView.hidden = true;
  loginView.hidden = false;
  $("loginPassword").value = "";
});

/* ---------- Lain-lain ---------- */
$("infoForm").addEventListener("submit", saveInfo);
$("resetFormBtn").addEventListener("click", resetForm);
$("refreshBtn").addEventListener("click", () => loadData(true));
$("historySearch").addEventListener("input", renderHistory);

let revealDone = false;
function initReveal() {
  if (revealDone) return;
  revealDone = true;
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.08 });
  items.forEach(el => io.observe(el));
}

if (sessionToken()) showDashboard();
