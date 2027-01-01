"use strict";
/* POST /api/admin-login — verifikasi password admin di backend.
   Password dibaca dari env Vercel ADMIN_PASSWORD (tidak ada di
   frontend/repo). Berhasil -> token sesi bertanda tangan
   (env SESSION_SECRET bila ada, fallback turunan ADMIN_PASSWORD). */
const { createToken, passwordMatches, readJsonBody } = require("./_auth");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method tidak didukung." });
  }
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(503).json({
      ok: false,
      error: "Env ADMIN_PASSWORD belum diisi di Vercel. Isi dulu lalu redeploy (lihat README.txt)."
    });
  }
  const body = await readJsonBody(req);
  if (!passwordMatches(body.password)) {
    return res.status(401).json({ ok: false, error: "Password salah. Coba lagi ya." });
  }
  return res.status(200).json({ ok: true, token: createToken() });
};
