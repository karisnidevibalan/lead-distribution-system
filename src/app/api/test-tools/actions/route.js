import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { allocateLeadById } from "@/lib/allocateLead";
import { deliverNotifications } from "@/lib/notifications";
import { resetDemoData, SETTINGS_DOC_ID } from "@/lib/seedData";
import { AppSetting, Lead, Provider } from "@/models/index";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggleNotificationFailure"),
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("toggleProviderActive"),
    providerCode: z.string().trim().min(2),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("retryLead"),
    leadId: z
      .string()
      .trim()
      .refine((v) => mongoose.Types.ObjectId.isValid(v), "Invalid leadId"),
  }),
  z.object({
    action: z.literal("retryAll"),
  }),
  z.object({
    action: z.literal("retryNotifications"),
  }),
  z.object({
    action: z.literal("resetDemoData"),
  }),
]);

/**
 * POST /api/test-tools/actions
 * Protected admin endpoint for toggling test switches, toggling provider active
 * status, retrying pending allocations/failed notifications, and resetting demo data.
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

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid action payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    await dbConnect();

    if (data.action === "toggleNotificationFailure") {
      await AppSetting.findByIdAndUpdate(
        SETTINGS_DOC_ID,
        { $set: { forceNotificationFailure: data.enabled } },
        { upsert: true }
      );
      return NextResponse.json({
        ok: true,
        forceNotificationFailure: data.enabled,
      });
    }

    if (data.action === "toggleProviderActive") {
      const updated = await Provider.findOneAndUpdate(
        { code: data.providerCode.toUpperCase() },
        { $set: { isActive: data.isActive } },
        { returnDocument: "after" }
      ).lean();
      if (!updated) {
        return NextResponse.json(
          { error: `Provider ${data.providerCode} not found.` },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        providerCode: updated.code,
        isActive: updated.isActive,
      });
    }

    if (data.action === "retryLead") {
      const result = await allocateLeadById(data.leadId);
      if (!result.found) {
        return NextResponse.json({ error: "Lead not found." }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        leadId: String(result.lead._id),
        status: result.lead.status,
        pendingReason: result.lead.pendingReason,
        assignedCount: result.assignedProviders.length,
        notifications: result.notifications,
      });
    }

    if (data.action === "retryNotifications") {
      const notifResults = await deliverNotifications();
      const sent = notifResults.filter((n) => n.status === "SENT").length;
      const failed = notifResults.filter((n) => n.status === "FAILED").length;
      return NextResponse.json({
        ok: true,
        retried: notifResults.length,
        sent,
        failed,
      });
    }

    if (data.action === "retryAll") {
      const pendingLeads = await Lead.find({ status: "PENDING" })
        .sort({ createdAt: 1 })
        .select("_id")
        .lean();

      let leadsAllocated = 0;
      let leadsStillPending = 0;
      for (const pending of pendingLeads) {
        const res = await allocateLeadById(pending._id);
        if (res.lead?.status === "ALLOCATED") {
          leadsAllocated += 1;
        } else {
          leadsStillPending += 1;
        }
      }

      // Also retry any remaining FAILED/PENDING notifications on already-allocated leads
      // without ever creating new assignments.
      const notifResults = await deliverNotifications();
      const notificationsSent = notifResults.filter(
        (n) => n.status === "SENT"
      ).length;
      const notificationsFailed = notifResults.filter(
        (n) => n.status === "FAILED"
      ).length;

      return NextResponse.json({
        ok: true,
        leadsRetried: pendingLeads.length,
        leadsAllocated,
        leadsStillPending,
        notificationsRetried: notifResults.length,
        notificationsSent,
        notificationsFailed,
      });
    }

    if (data.action === "resetDemoData") {
      const summary = await resetDemoData();
      return NextResponse.json(summary);
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("POST /api/test-tools/actions error:", err);
    return NextResponse.json(
      { error: "Test tool action failed", details: err.message },
      { status: 500 }
    );
  }
}
