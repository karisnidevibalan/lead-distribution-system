import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { signWebhookPayload } from "@/lib/webhookSecurity";
import { POST as handleWebhookPost } from "@/app/api/webhook/payment-success/route";

const dispatchSchema = z.object({
  mode: z.enum(["succeed", "fail", "duplicate", "invalid_signature"]),
  paymentId: z.string().trim().min(1),
  eventId: z.string().trim().optional(),
  eventType: z.enum(["payment.succeeded", "payment.failed"]).optional(),
});

/**
 * POST /api/test-tools/webhook-dispatch
 * Server-side test helper that signs webhook payloads with WEBHOOK_SECRET
 * (so the secret never leaves the server) and dispatches them through the
 * real POST /api/webhook/payment-success handler.
 */
export async function POST(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = dispatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid dispatch request." },
      { status: 400 }
    );
  }

  const { mode, paymentId } = parsed.data;
  const eventType =
    parsed.data.eventType ||
    (mode === "fail" ? "payment.failed" : "payment.succeeded");
  const eventId =
    parsed.data.eventId ||
    `evt_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

  const rawBody = JSON.stringify({
    eventId,
    paymentId,
    eventType,
  });

  const signature =
    mode === "invalid_signature"
      ? "0".repeat(64)
      : signWebhookPayload(rawBody);

  // Invoke the actual webhook Route Handler with raw bytes + signature header.
  const syntheticRequest = new Request(
    "http://internal.prowider/api/webhook/payment-success",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-signature": signature,
      },
      body: rawBody,
    }
  );

  const webhookRes = await handleWebhookPost(syntheticRequest);
  const webhookJson = await webhookRes.json().catch(() => ({}));

  return NextResponse.json({
    dispatched: {
      mode,
      eventId,
      paymentId,
      eventType,
      signedWithValidSecret: mode !== "invalid_signature",
    },
    httpStatus: webhookRes.status,
    webhookResponse: webhookJson,
  });
}
