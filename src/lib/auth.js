import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "prowider_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET environment variable is not configured.");
  }
  return secret;
}

function sha256Buffer(value) {
  return crypto.createHash("sha256").update(String(value), "utf8").digest();
}

/**
 * Constant-time comparison of the submitted admin password against ADMIN_PASSWORD.
 * Hashing both inputs ensures equal buffer lengths so timingSafeEqual never leaks length.
 */
export function verifyAdminPassword(candidatePassword) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof candidatePassword !== "string") {
    return false;
  }
  return crypto.timingSafeEqual(
    sha256Buffer(candidatePassword),
    sha256Buffer(expected)
  );
}

export function createAdminSessionToken() {
  const payload = {
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    nonce: crypto.randomBytes(8).toString("hex"),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload, "utf8")
    .digest("hex");

  return `${encodedPayload}.${sig}`;
}

export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== "string") {
    return false;
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }
  const [encodedPayload, providedSig] = parts;
  if (!/^[a-f0-9]{64}$/i.test(providedSig)) {
    return false;
  }

  let expectedSig;
  try {
    expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encodedPayload, "utf8")
      .digest("hex");
  } catch {
    return false;
  }

  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    );
    return (
      decoded?.role === "admin" &&
      typeof decoded.exp === "number" &&
      decoded.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Returns null if the caller holds a valid signed httpOnly admin session cookie,
 * or a 401 NextResponse if unauthenticated.
 */
export async function requireAdmin() {
  const ok = await isAdminAuthenticated();
  if (!ok) {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: 401 }
    );
  }
  return null;
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
