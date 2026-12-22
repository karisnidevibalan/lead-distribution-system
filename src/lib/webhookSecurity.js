import crypto from "node:crypto";

function getWebhookSecret() {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("WEBHOOK_SECRET environment variable is not configured.");
  }
  return secret;
}

/**
 * Signs a raw JSON string payload with HMAC-SHA256 using WEBHOOK_SECRET.
 * Runs strictly on the server so WEBHOOK_SECRET never reaches the browser.
 */
export function signWebhookPayload(rawBody) {
  return crypto
    .createHmac("sha256", getWebhookSecret())
    .update(rawBody, "utf8")
    .digest("hex");
}

/**
 * Verifies an incoming x-webhook-signature header against the raw request body
 * using constant-time comparison (crypto.timingSafeEqual) before JSON parsing.
 */
export function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!signatureHeader || typeof signatureHeader !== "string") {
    return false;
  }

  const normalized = signatureHeader.trim().replace(/^sha256=/i, "");
  if (!/^[a-f0-9]{64}$/i.test(normalized)) {
    return false;
  }

  let expectedHex;
  try {
    expectedHex = signWebhookPayload(rawBody);
  } catch {
    return false;
  }

  const providedBuf = Buffer.from(normalized, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
