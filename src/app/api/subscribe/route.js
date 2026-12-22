import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Payment, Provider } from "@/models/index";

const subscribeSchema = z
  .object({
    providerCode: z.string().trim().optional(),
    providerId: z.string().trim().optional(),
    amount: z.number().int().min(1).max(100000).optional(),
  })
  .refine((data) => Boolean(data.providerCode || data.providerId), {
    message: "Provide either providerCode (e.g. P1) or providerId.",
  });

/**
 * POST /api/subscribe
 * Protected admin/provider action that creates a PENDING payment record.
 * Never activates subscription or resets quota on its own; only a verified
 * payment.succeeded webhook can finalize the payment and reset usedQuota.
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

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid subscription request.",
      },
      { status: 400 }
    );
  }

  try {
    await dbConnect();

    const { providerCode, providerId, amount = 999 } = parsed.data;
    let provider = null;

    if (providerId) {
      if (!mongoose.Types.ObjectId.isValid(providerId)) {
        return NextResponse.json(
          { error: "Invalid providerId format." },
          { status: 400 }
        );
      }
      provider = await Provider.findById(providerId).lean();
    } else if (providerCode) {
      provider = await Provider.findOne({
        code: providerCode.toUpperCase(),
      }).lean();
    }

    if (!provider) {
      return NextResponse.json(
        { error: "Provider not found." },
        { status: 404 }
      );
    }

    const payment = await Payment.create({
      providerId: provider._id,
      amount,
      status: "PENDING",
    });

    return NextResponse.json(
      {
        payment: {
          id: String(payment._id),
          providerId: String(provider._id),
          providerCode: provider.code,
          providerName: provider.name,
          amount: payment.amount,
          status: payment.status,
          createdAt: payment.createdAt,
        },
        message:
          "Pending payment created. Provider quota will only reset after a verified payment.succeeded webhook.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/subscribe error:", err);
    return NextResponse.json(
      { error: "Failed to create pending subscription", details: err.message },
      { status: 500 }
    );
  }
}
