import Service from "./Service.js";
import Provider from "./Provider.js";
import ServiceEligibility from "./ServiceEligibility.js";
import Lead from "./Lead.js";
import Assignment from "./Assignment.js";
import Notification from "./Notification.js";
import Payment from "./Payment.js";
import WebhookEvent from "./WebhookEvent.js";
import WebhookLog from "./WebhookLog.js";
import SystemLock from "./SystemLock.js";
import AppSetting from "./AppSetting.js";

const ALL_MODELS = [
  Service,
  Provider,
  ServiceEligibility,
  Lead,
  Assignment,
  Notification,
  Payment,
  WebhookEvent,
  WebhookLog,
  SystemLock,
  AppSetting,
];

/**
 * Builds every collection and unique/compound index in MongoDB sequentially
 * before any live traffic arrives.
 */
export async function ensureAllIndexes() {
  for (const Model of ALL_MODELS) {
    await Model.createIndexes();
  }
}

export {
  Service,
  Provider,
  ServiceEligibility,
  Lead,
  Assignment,
  Notification,
  Payment,
  WebhookEvent,
  WebhookLog,
  SystemLock,
  AppSetting,
};
