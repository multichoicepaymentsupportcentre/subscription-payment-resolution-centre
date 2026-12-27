const crypto = require("crypto");

const COOKIE_NAME = "arhms_support_capability";
const COOKIE_MAX_AGE_SECONDS = 300;

function getCookie(req, name) {
  const cookieHeader = req.headers?.cookie || "";
  const prefix = `${name}=`;

  for (const part of cookieHeader.split(";")) {
    const cookie = part.trim();
    if (cookie.startsWith(prefix)) {
      return decodeURIComponent(cookie.slice(prefix.length));
    }
  }

  return null;
}

function getHost(req) {
  return req.headers?.["x-forwarded-host"] || req.headers?.host || "";
}

function isSameOrigin(req) {
  const host = getHost(req).split(",")[0].trim();
  if (!host) return false;

  const origin = req.headers?.origin;
  const referer = req.headers?.referer;
  const source = origin || (referer ? new URL(referer).origin : null);

  if (!source) return false;

  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}

function getCapabilitySecret() {
  return process.env.ARHMS_CAPABILITY_SECRET || null;
}

function sign(value, secret) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

function createCapability(req, res, scope, subject) {
  const secret = getCapabilitySecret();
  if (!secret) return false;

  const payload = Buffer.from(JSON.stringify({
    scope,
    subject,
    expiresAt: Date.now() + COOKIE_MAX_AGE_SECONDS * 1000
  })).toString("base64url");
  const signature = sign(payload, secret);
  const secure = (req.headers?.["x-forwarded-proto"] || "").includes("https");
  const cookie = [
    `${COOKIE_NAME}=${encodeURIComponent(`${payload}.${signature}`)}`,
    "Path=/api",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
    secure ? "Secure" : ""
  ].filter(Boolean).join("; ");

  res.setHeader("Set-Cookie", cookie);
  return true;
}

function verifyCapability(req, scope, subject) {
  const secret = getCapabilitySecret();
  if (!secret) return false;

  const cookie = getCookie(req, COOKIE_NAME);
  if (!cookie) return false;

  const separator = cookie.lastIndexOf(".");
  if (separator < 1) return false;

  const payload = cookie.slice(0, separator);
  const signature = cookie.slice(separator + 1);
  const expected = sign(payload, secret);

  if (signature.length !== expected.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return parsed.scope === scope
      && parsed.subject === subject
      && Number.isFinite(parsed.expiresAt)
      && parsed.expiresAt > Date.now();
  } catch {
    return false;
  }
}

module.exports = {
  isSameOrigin,
  createCapability,
  verifyCapability
};
