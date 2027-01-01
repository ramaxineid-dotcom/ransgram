"use strict";
/* POST /api/admin-data — tulis info update ke Firebase RTDB lewat
   backend, hanya dengan token sesi admin yang valid.
   Action: { action:"save", info:{...} }   -> PUT /updateInfo/history/{id} + /updateInfo/current
           { action:"delete", id, isCurrent } -> DELETE history (+ current bila isCurrent)
   Field info sama persis seperti yang dibaca APK:
   id/title/version/versionCode/notes/downloadUrl/active/force/createdAt/updatedAt.

   Akses RTDB dari backend:
   - Default: REST biasa. Ini jalan bila Rules mengizinkan tulis
     /updateInfo (Pilihan A di README.txt).
   - Bila env FIREBASE_SERVICE_ACCOUNT_JSON diisi (JSON service
     account Firebase), backend memakai OAuth2 service account,
     sehingga Rules bisa dikunci: baca publik, tulis ditolak untuk
     semua kecuali backend ini (Pilihan B di README.txt). */
const crypto = require("crypto");
const { verifyToken, readJsonBody } = require("./_auth");

const DB_URL = "https://ransgram-default-rtdb.asia-southeast1.firebasedatabase.app";
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/;

function cleanInfo(raw) {
  if (!raw || typeof raw !== "object") return null;
  const notes = Array.isArray(raw.notes)
    ? raw.notes.filter((n) => typeof n === "string" && n.trim()).map((n) => n.trim().slice(0, 300)).slice(0, 60)
    : [];
  const info = {
    id: String(raw.id || ""),
    title: String(raw.title || "").trim().slice(0, 90),
    version: String(raw.version || "").trim().slice(0, 30),
    versionCode: parseInt(raw.versionCode, 10),
    notes: notes,
    downloadUrl: String(raw.downloadUrl || "").trim().slice(0, 500),
    active: raw.active === true,
    force: raw.force === true,
    createdAt: Number(raw.createdAt) || Date.now(),
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
  if (!ID_RE.test(info.id)) return null;
  if (!info.title || !info.version) return null;
  if (!Number.isInteger(info.versionCode) || info.versionCode < 1) return null;
  if (!info.notes.length) return null;
  if (!/^https?:\/\/\S+$/i.test(info.downloadUrl)) return null;
  return info;
}

/* --- OAuth2 service account (opsional, untuk Rules terkunci) --- */
let cachedToken = null;
let cachedTokenExp = 0;
function b64url(input) {
  return Buffer.from(input).toString("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function serviceAccountToken() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  if (cachedToken && Date.now() < cachedTokenExp - 60000) return cachedToken;
  const sa = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));
  const unsigned = header + "." + claims;
  const signature = b64url(
    crypto.createSign("RSA-SHA256").update(unsigned).sign(sa.private_key)
  );
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") +
          "&assertion=" + encodeURIComponent(unsigned + "." + signature)
  });
  if (!res.ok) throw new Error("Gagal ambil token service account Firebase (" + res.status + ").");
  const data = await res.json();
  cachedToken = data.access_token;
  cachedTokenExp = Date.now() + (Number(data.expires_in) || 3600) * 1000;
  return cachedToken;
}

async function dbWrite(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  const token = await serviceAccountToken();
  if (token) headers.Authorization = "Bearer " + token;
  const res = await fetch(DB_URL + path + ".json", {
    method: method,
    headers: headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!res.ok) {
    let detail = "";
    try { const j = await res.json(); detail = j && j.error ? String(j.error) : ""; } catch (e) {}
    throw new Error(
      res.status === 401 || res.status === 403
        ? "Firebase menolak tulis (Rules). Pasang Rules Pilihan A, atau isi env FIREBASE_SERVICE_ACCOUNT_JSON untuk Pilihan B — lihat README.txt."
        : "Firebase error " + res.status + (detail ? ": " + detail : "")
    );
  }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method tidak didukung." });
  }
  const auth = String(req.headers.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!verifyToken(token)) {
    return res.status(401).json({ ok: false, error: "Sesi tidak valid, login lagi ya." });
  }
  const body = await readJsonBody(req);
  try {
    if (body.action === "save") {
      const info = cleanInfo(body.info);
      if (!info) return res.status(400).json({ ok: false, error: "Data info update tidak lengkap / tidak valid." });
      await dbWrite("PUT", "/updateInfo/history/" + info.id, info);
      await dbWrite("PUT", "/updateInfo/current", info);
      return res.status(200).json({ ok: true, info: info });
    }
    if (body.action === "delete") {
      const id = String(body.id || "");
      if (!ID_RE.test(id)) return res.status(400).json({ ok: false, error: "ID info tidak valid." });
      await dbWrite("DELETE", "/updateInfo/history/" + id);
      if (body.isCurrent === true) await dbWrite("DELETE", "/updateInfo/current");
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ ok: false, error: "Action tidak dikenal." });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message || "Gagal menulis ke Firebase." });
  }
};
