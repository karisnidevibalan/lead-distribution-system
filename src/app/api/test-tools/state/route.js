import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { SETTINGS_DOC_ID } from "@/lib/seedData";
import { getCurrentISTPeriod } from "@/lib/time";
import {
  AppSetting,
  Lead,
  Notification,
  Payment,
  Provider,
  Service,
  WebhookEvent,
  WebhookLog,
} from "@/models/index";

/**
 * GET /api/test-tools/state
 * Protected admin endpoint returning live quotas, services/cursors,
 * pending leads, failed/pending notifications, recent payments, webhook logs,
 * and the persisted notification failure switch.
 */
export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    await dbConnect();

    const [
      providers,
      services,
      pendingLeads,
      pendingNotifications,
      recentPayments,
      recentWebhookLogs,
      settings,
    ] = await Promise.all([
      Provider.find({}).sort({ code: 1 }).lean(),
      Service.find({}).sort({ code: 1 }).lean(),
      Lead.find({ status: "PENDING" }).sort({ createdAt: -1 }).lean(),
      Notification.find({ status: { $in: ["FAILED", "PENDING"] } })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Payment.find({}).sort({ createdAt: -1 }).limit(15).lean(),
      WebhookLog.find({}).sort({ createdAt: -1 }).limit(15).lean(),
      AppSetting.findById(SETTINGS_DOC_ID).lean(),
    ]);

    const providerById = new Map(providers.map((p) => [String(p._id), p]));
    const leadIds = pendingNotifications.map((n) => n.leadId);
    const notifLeads =
      leadIds.length > 0
        ? await Lead.find({ _id: { $in: leadIds } })
            .select("customerName mobile serviceCode")
            .lean()
        : [];
    const notifLeadById = new Map(notifLeads.map((l) => [String(l._id), l]));

    const paymentIds = recentPayments.map((p) => p._id);
    const webhookEventsForPayments =
      paymentIds.length > 0
        ? await WebhookEvent.find({ paymentId: { $in: paymentIds } })
            .sort({ processedAt: 1 })
            .lean()
        : [];
    const eventByPaymentId = new Map();
    for (const evt of webhookEventsForPayments) {
      const key = String(evt.paymentId);
      if (!eventByPaymentId.has(key)) {
        eventByPaymentId.set(key, evt);
      }
    }

    const currentPeriod = getCurrentISTPeriod();

    return NextResponse.json(
      {
        providers: providers.map((p) => {
          const usedQuota = p.quotaPeriod === currentPeriod ? p.usedQuota : 0;
          return {
            id: String(p._id),
            code: p.code,
            name: p.name,
            email: p.email,
            isActive: p.isActive,
            subscriptionStatus: p.subscriptionStatus,
            monthlyQuota: p.monthlyQuota,
            usedQuota,
            remainingQuota: Math.max(0, p.monthlyQuota - usedQuota),
            totalLeadsReceived: p.totalLeadsReceived,
            quotaPeriod: currentPeriod,
          };
        }),
        services: services.map((s) => ({
          code: s.code,
          name: s.name,
          rotationCursor: s.rotationCursor,
        })),
        pendingLeads: pendingLeads.map((l) => ({
          id: String(l._id),
          customerName: l.customerName,
          mobile: l.mobile,
          city: l.city,
          serviceCode: l.serviceCode,
          pendingReason: l.pendingReason || "Awaiting allocation",
          createdAt: l.createdAt,
        })),
        failedNotifications: pendingNotifications.map((n) => {
          const prov = providerById.get(String(n.providerId));
          const lead = notifLeadById.get(String(n.leadId));
          return {
            id: String(n._id),
            leadId: String(n.leadId),
            leadMobile: lead?.mobile || "-",
            serviceCode: lead?.serviceCode || "-",
            providerCode: prov?.code || "-",
            recipientEmail: n.recipientEmail,
            status: n.status,
            attempts: n.attempts,
            lastError: n.lastError,
            createdAt: n.createdAt,
          };
        }),
        recentPayments: recentPayments.map((pay) => {
          const prov = providerById.get(String(pay.providerId));
          const evt = eventByPaymentId.get(String(pay._id));
          return {
            id: String(pay._id),
            providerCode: prov?.code || "-",
            providerName: prov?.name || "-",
            amount: pay.amount,
            status: pay.status,
            eventId: evt?.eventId || null,
            eventType: evt?.eventType || null,
            createdAt: pay.createdAt,
          };
        }),
        recentWebhookLogs: recentWebhookLogs.map((log) => ({
          id: String(log._id),
          outcome: log.outcome,
          eventId: log.eventId,
          reason: log.reason,
          createdAt: log.createdAt,
        })),
        forceNotificationFailure: Boolean(settings?.forceNotificationFailure),
        fetchedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/test-tools/state error:", err);
    return NextResponse.json(
      { error: "Failed to load test tools state", details: err.message },
      { status: 500 }
    );
  }
}
