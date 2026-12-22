import { AppSetting, Notification } from "../models/index.js";
import { SETTINGS_DOC_ID } from "./seedData.js";

/**
 * Simulates delivering email notifications outside of any database transaction.
 * Reuses existing Notification documents so retries never create duplicate records
 * or duplicate provider assignments.
 */
export async function deliverNotifications(filter = {}) {
  const settings = await AppSetting.findById(SETTINGS_DOC_ID).lean();
  const forceFailure = Boolean(settings?.forceNotificationFailure);

  const query = {
    status: { $in: ["PENDING", "FAILED"] },
    ...filter,
  };

  const pendingNotifications = await Notification.find(query).sort({
    createdAt: 1,
  });

  const results = [];

  for (const notif of pendingNotifications) {
    if (forceFailure) {
      const errorMsg =
        "Simulated email delivery failure (forceNotificationFailure is enabled)";
      await Notification.updateOne(
        { _id: notif._id },
        {
          $set: { status: "FAILED", lastError: errorMsg },
          $inc: { attempts: 1 },
        }
      );
      results.push({
        notificationId: String(notif._id),
        leadId: String(notif.leadId),
        providerId: String(notif.providerId),
        recipientEmail: notif.recipientEmail,
        status: "FAILED",
        error: errorMsg,
      });
    } else {
      // Simulated email dispatch (no external SMTP required for demo).
      console.info(
        `[Notification SENT] to=${notif.recipientEmail} lead=${notif.leadId} assignment=${notif.assignmentId}`
      );
      const now = new Date();
      await Notification.updateOne(
        { _id: notif._id },
        {
          $set: { status: "SENT", lastError: null, sentAt: now },
          $inc: { attempts: 1 },
        }
      );
      results.push({
        notificationId: String(notif._id),
        leadId: String(notif.leadId),
        providerId: String(notif.providerId),
        recipientEmail: notif.recipientEmail,
        status: "SENT",
        sentAt: now.toISOString(),
      });
    }
  }

  return results;
}

export async function deliverNotificationsForLead(leadId) {
  return deliverNotifications({ leadId });
}
