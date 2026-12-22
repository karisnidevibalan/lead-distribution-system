import {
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
  ensureAllIndexes,
} from "../models/index.js";
import { getCurrentISTPeriod } from "./time.js";

export const LOCK_DOC_ID = "global_allocation_lock";
export const SETTINGS_DOC_ID = "demo_settings";

const SERVICES_SEED = [
  { code: "S1", name: "Service 1" },
  { code: "S2", name: "Service 2" },
  { code: "S3", name: "Service 3" },
];

const PROVIDERS_SEED = Array.from({ length: 8 }, (_, idx) => {
  const num = idx + 1;
  return {
    code: `P${num}`,
    name: `Provider ${num}`,
    email: `provider${num}@prowider.demo`,
    monthlyQuota: 10,
  };
});

const ELIGIBILITY_SEED = [
  // Service 1: Provider 1 mandatory, Providers 2, 3, 4 in pool
  { serviceCode: "S1", providerCode: "P1", role: "MANDATORY", poolOrder: null },
  { serviceCode: "S1", providerCode: "P2", role: "POOL", poolOrder: 0 },
  { serviceCode: "S1", providerCode: "P3", role: "POOL", poolOrder: 1 },
  { serviceCode: "S1", providerCode: "P4", role: "POOL", poolOrder: 2 },

  // Service 2: Provider 5 mandatory, Providers 6, 7, 8 in pool
  { serviceCode: "S2", providerCode: "P5", role: "MANDATORY", poolOrder: null },
  { serviceCode: "S2", providerCode: "P6", role: "POOL", poolOrder: 0 },
  { serviceCode: "S2", providerCode: "P7", role: "POOL", poolOrder: 1 },
  { serviceCode: "S2", providerCode: "P8", role: "POOL", poolOrder: 2 },

  // Service 3: Providers 1 & 4 mandatory, Providers 2, 3, 5, 6, 7, 8 in pool
  { serviceCode: "S3", providerCode: "P1", role: "MANDATORY", poolOrder: null },
  { serviceCode: "S3", providerCode: "P4", role: "MANDATORY", poolOrder: null },
  { serviceCode: "S3", providerCode: "P2", role: "POOL", poolOrder: 0 },
  { serviceCode: "S3", providerCode: "P3", role: "POOL", poolOrder: 1 },
  { serviceCode: "S3", providerCode: "P5", role: "POOL", poolOrder: 2 },
  { serviceCode: "S3", providerCode: "P6", role: "POOL", poolOrder: 3 },
  { serviceCode: "S3", providerCode: "P7", role: "POOL", poolOrder: 4 },
  { serviceCode: "S3", providerCode: "P8", role: "POOL", poolOrder: 5 },
];

/**
 * Idempotently seeds services, providers, eligibility rules, lock/settings docs,
 * and ensures every MongoDB index exists before any application traffic.
 * Safe to run repeatedly on deploy or restart without overwriting live quotas/cursors.
 */
export async function seedDatabase() {
  await ensureAllIndexes();

  const currentPeriod = getCurrentISTPeriod();
  const serviceMap = new Map();
  const providerMap = new Map();

  for (const svc of SERVICES_SEED) {
    const doc = await Service.findOneAndUpdate(
      { code: svc.code },
      {
        $set: { name: svc.name },
        $setOnInsert: { rotationCursor: -1 },
      },
      { upsert: true, returnDocument: "after" }
    );
    serviceMap.set(svc.code, doc);
  }

  for (const prov of PROVIDERS_SEED) {
    const doc = await Provider.findOneAndUpdate(
      { code: prov.code },
      {
        $set: {
          name: prov.name,
          email: prov.email,
          monthlyQuota: prov.monthlyQuota,
        },
        $setOnInsert: {
          isActive: true,
          subscriptionStatus: "ACTIVE",
          usedQuota: 0,
          quotaPeriod: currentPeriod,
          totalLeadsReceived: 0,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    providerMap.set(prov.code, doc);
  }

  for (const rule of ELIGIBILITY_SEED) {
    const serviceDoc = serviceMap.get(rule.serviceCode);
    const providerDoc = providerMap.get(rule.providerCode);
    await ServiceEligibility.findOneAndUpdate(
      { serviceId: serviceDoc._id, providerId: providerDoc._id },
      {
        $set: {
          role: rule.role,
          poolOrder: rule.poolOrder,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
  }

  await SystemLock.findOneAndUpdate(
    { _id: LOCK_DOC_ID },
    { $setOnInsert: { seq: 0 } },
    { upsert: true, returnDocument: "after" }
  );

  await AppSetting.findOneAndUpdate(
    { _id: SETTINGS_DOC_ID },
    { $setOnInsert: { forceNotificationFailure: false } },
    { upsert: true, returnDocument: "after" }
  );

  return {
    servicesCount: serviceMap.size,
    providersCount: providerMap.size,
    rulesCount: ELIGIBILITY_SEED.length,
    period: currentPeriod,
  };
}

/**
 * Clears transactional demo collections and restores quotas, rotation cursors,
 * provider active states, and notification failure switches to initial defaults.
 */
export async function resetDemoData() {
  const currentPeriod = getCurrentISTPeriod();

  await Notification.deleteMany({});
  await Assignment.deleteMany({});
  await Lead.deleteMany({});
  await WebhookEvent.deleteMany({});
  await WebhookLog.deleteMany({});
  await Payment.deleteMany({});

  await seedDatabase();

  await Service.updateMany({}, { $set: { rotationCursor: -1 } });
  await Provider.updateMany(
    {},
    {
      $set: {
        isActive: true,
        subscriptionStatus: "ACTIVE",
        usedQuota: 0,
        quotaPeriod: currentPeriod,
        totalLeadsReceived: 0,
      },
    }
  );
  await AppSetting.findByIdAndUpdate(
    SETTINGS_DOC_ID,
    { $set: { forceNotificationFailure: false } },
    { upsert: true }
  );

  return { ok: true, period: currentPeriod };
}
