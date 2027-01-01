"use strict";
/* Sesi admin RansGram — token bertanda tangan HMAC-SHA256.
   Kunci tanda tangan: env SESSION_SECRET bila ada, kalau tidak
   diturunkan dari env ADMIN_PASSWORD (hash, bukan password mentah).
   Password tidak pernah dikirim ke frontend / tidak ada di repo. */
const crypto = require("crypto");

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam

function signingKey() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.ADMIN_PASSWORD) {
    return crypto.createHash("sha256")
      .update("ransgram-session:" + process.env.ADMIN_PASSWORD)
      .digest("hex");
  }
  return null;
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64")
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sign(payloadB64, key) {
  return b64url(crypto.createHmac("sha256", key).update(payloadB64).digest());
}

function createToken() {
  const key = signingKey();
  if (!key) return null;
  const payload = b64url(JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS }));
  return payload + "." + sign(payload, key);
}

function verifyToken(token) {
  const key = signingKey();
  if (!key || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const expected = sign(parts[0], key);
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const payload = JSON.parse(
      Buffer.from(parts[0].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
    );
    return typeof payload.exp === "number" && payload.exp > Date.now();
  } catch (e) {
    return false;
  }
}

function passwordMatches(input) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof input !== "string" || !input) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === "object") return resolve(req.body);
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; if (raw.length > 200000) req.destroy(); });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { resolve({}); }
    });
    req.on("error", () => resolve({}));
  });
}

module.exports = { createToken, verifyToken, passwordMatches, readJsonBody, TOKEN_TTL_MS };
