import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/webhookSecurity";
import { LOCK_DOC_ID } from "@/lib/seedData";
import { getCurrentISTPeriod } from "@/lib/time";
import {
  Payment,
  Provider,
  SystemLock,
  WebhookEvent,
  WebhookLog,
} from "@/models/index";

const webhookPayloadSchema = z.object({
  eventId: z.string().trim().min(3, "eventId is required"),
  paymentId: z
    .string()
    .trim()
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: "Valid paymentId is required",
    }),
  eventType: z.enum(["payment.succeeded", "payment.failed"]),
});

async function recordWebhookLog({ outcome, eventId = null, reason, rawBody }) {
  try {
    await WebhookLog.create({
      outcome,
      eventId,
      reason,
      // Store only a truncated snippet; rejected payloads are untrusted.
      rawPayloadSnippet: String(rawBody || "").slice(0, 300),
    });
  } catch (logErr) {
    console.error("Failed to persist WebhookLog:", logErr);
  }
}

/**
 * POST /api/webhook/payment-success
 * 1. Read raw body text and verify HMAC-SHA256 signature with timingSafeEqual BEFORE parsing.
 * 2. Inside a transaction using the shared SystemLock, insert WebhookEvent (unique eventId),
 *    transition Payment out of PENDING at most once, and reset provider usedQuota on success.
 * 3. Catch duplicate eventId (11000) outside the transaction and log all outcomes in webhooklogs.
 */
export async function POST(request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature");

  await dbConnect();

  // 1. Verify HMAC-SHA256 of the raw body before parsing untrusted JSON.
  if (!verifyWebhookSignature(rawBody, signature)) {
    await recordWebhookLog({
      outcome: "REJECTED",
      eventId: null,
      reason: "Invalid or missing HMAC-SHA256 signature",
      rawBody,
    });
    return NextResponse.json(
      {
        ok: false,
        outcome: "REJECTED",
        error: "Invalid webhook signature.",
      },
      { status: 401 }
    );
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    await recordWebhookLog({
      outcome: "REJECTED",
      eventId: null,
      reason: "Malformed JSON payload after signature check",
      rawBody,
    });
    return NextResponse.json(
      { ok: false, outcome: "REJECTED", error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = webhookPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    await recordWebhookLog({
      outcome: "REJECTED",
      eventId:
        typeof parsedJson?.eventId === "string" ? parsedJson.eventId : null,
      reason: parsed.error.issues[0]?.message || "Invalid webhook payload schema",
      rawBody,
    });
    return NextResponse.json(
      {
        ok: false,
        outcome: "REJECTED",
        error:
          parsed.error.issues[0]?.message || "Invalid webhook payload schema.",
      },
      { status: 400 }
    );
  }

  const { eventId, paymentId, eventType } = parsed.data;
  const session = await mongoose.startSession();
  let txResult = null;

  try {
    await session.withTransaction(async () => {
      // Acquire the same shared lock used by lead allocation so quota resets never race leads.
      await SystemLock.findOneAndUpdate(
        { _id: LOCK_DOC_ID },
        { $inc: { seq: 1 } },
        { upsert: true, session }
      );

      // Unique index on webhookevents.eventId rejects duplicate deliveries atomically.
      await WebhookEvent.create(
        [
          {
            eventId,
            paymentId,
            eventType,
          },
        ],
        { session }
      );

      const existingPayment = await Payment.findById(paymentId).session(session);
      if (!existingPayment) {
        const notFoundErr = new Error("Payment record not found.");
        notFoundErr.code = "PAYMENT_NOT_FOUND";
        throw notFoundErr;
      }

      const nextStatus =
        eventType === "payment.succeeded" ? "SUCCEEDED" : "FAILED";

      // Conditional transition ensures a Payment leaves PENDING at most once,
      // even if a second distinct eventId arrives for the same paymentId.
      const updatedPayment = await Payment.findOneAndUpdate(
        { _id: paymentId, status: "PENDING" },
        { $set: { status: nextStatus } },
        { session, returnDocument: "after" }
      );

      if (!updatedPayment) {
        const finalizedErr = new Error(
          `Payment ${paymentId} is already finalized (${existingPayment.status}); quota not modified.`
        );
        finalizedErr.code = "PAYMENT_ALREADY_FINALIZED";
        throw finalizedErr;
      }

      let updatedProvider = null;
      if (eventType === "payment.succeeded") {
        updatedProvider = await Provider.findOneAndUpdate(
          { _id: updatedPayment.providerId },
          {
            $set: {
              usedQuota: 0,
              quotaPeriod: getCurrentISTPeriod(),
              subscriptionStatus: "ACTIVE",
            },
          },
          { session, returnDocument: "after" }
        );
      }

      txResult = {
        paymentId: String(updatedPayment._id),
        paymentStatus: updatedPayment.status,
        providerCode: updatedProvider?.code || null,
        usedQuota: updatedProvider?.usedQuota ?? null,
        quotaReset: eventType === "payment.succeeded",
      };
    });

    await recordWebhookLog({
      outcome: "ACCEPTED",
      eventId,
      reason:
        eventType === "payment.succeeded"
          ? `Payment succeeded; provider ${txResult.providerCode} quota reset to 0`
          : "Payment failed recorded; provider quota unchanged",
      rawBody,
    });

    return NextResponse.json({
      ok: true,
      outcome: "ACCEPTED",
      eventId,
      eventType,
      ...txResult,
    });
  } catch (err) {
    // Handle duplicate eventId (MongoDB E11000) outside the transaction.
    if (err?.code === 11000) {
      await recordWebhookLog({
        outcome: "DUPLICATE",
        eventId,
        reason: `Duplicate webhook eventId "${eventId}" ignored; quota not reset`,
        rawBody,
      });
      return NextResponse.json(
        {
          ok: false,
          outcome: "DUPLICATE",
          eventId,
          error: "Duplicate webhook event rejected; quota unchanged.",
        },
        { status: 409 }
      );
    }

    if (err?.code === "PAYMENT_ALREADY_FINALIZED") {
      await recordWebhookLog({
        outcome: "DUPLICATE",
        eventId,
        reason: err.message,
        rawBody,
      });
      return NextResponse.json(
        {
          ok: false,
          outcome: "DUPLICATE",
          eventId,
          error: err.message,
        },
        { status: 409 }
      );
    }

    if (err?.code === "PAYMENT_NOT_FOUND") {
      await recordWebhookLog({
        outcome: "REJECTED",
        eventId,
        reason: err.message,
        rawBody,
      });
      return NextResponse.json(
        {
          ok: false,
          outcome: "REJECTED",
          eventId,
          error: err.message,
        },
        { status: 404 }
      );
    }

    console.error("POST /api/webhook/payment-success error:", err);
    return NextResponse.json(
      { ok: false, error: "Webhook processing failed", details: err.message },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}
