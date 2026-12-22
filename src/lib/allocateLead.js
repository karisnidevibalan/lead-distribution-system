import mongoose from "mongoose";
import {
  Assignment,
  Lead,
  Notification,
  Provider,
  Service,
  ServiceEligibility,
  SystemLock,
} from "../models/index.js";
import { LOCK_DOC_ID } from "./seedData.js";
import { getCurrentISTPeriod } from "./time.js";
import { deliverNotificationsForLead } from "./notifications.js";

/**
 * Selects up to `count` eligible pool providers strictly after `rotationCursor`
 * in circular poolOrder, skipping inactive or quota-exhausted providers.
 */
function pickPoolProviders(poolRules, providerMap, rotationCursor, count) {
  if (count <= 0) {
    return { pickedRules: [], lastPoolOrder: rotationCursor };
  }
  if (poolRules.length === 0) {
    return { pickedRules: [], lastPoolOrder: rotationCursor };
  }

  // Find the first pool slot after rotationCursor; wrap to 0 if at/past the end.
  let startIdx = poolRules.findIndex((r) => r.poolOrder > rotationCursor);
  if (startIdx === -1) {
    startIdx = 0;
  }

  const pickedRules = [];
  for (let offset = 0; offset < poolRules.length; offset += 1) {
    const idx = (startIdx + offset) % poolRules.length;
    const rule = poolRules[idx];
    const prov = providerMap.get(String(rule.providerId));

    if (
      prov &&
      prov.isActive &&
      prov.subscriptionStatus === "ACTIVE" &&
      prov.usedQuota < prov.monthlyQuota
    ) {
      pickedRules.push(rule);
      if (pickedRules.length === count) {
        break;
      }
    }
  }

  const lastPoolOrder =
    pickedRules.length > 0
      ? pickedRules[pickedRules.length - 1].poolOrder
      : rotationCursor;

  return { pickedRules, lastPoolOrder };
}

/**
 * Atomically allocates a saved PENDING lead to exactly 3 providers (or 0 with a reason).
 * Safe to invoke concurrently or retry on an existing PENDING/ALLOCATED lead:
 * - Acquires a single shared SystemLock document first so parallel transactions serialize.
 * - Passes { session } to every query and runs every DB operation sequentially (no Promise.all).
 * - Never sends notifications inside the transaction; only creates PENDING Notification rows.
 */
export async function allocateLeadById(leadId) {
  const session = await mongoose.startSession();
  let txOutcome = null;

  try {
    await session.withTransaction(async () => {
      // 1. Touch the shared lock document first so competing transactions conflict
      //    and MongoDB retries them cleanly one after another.
      await SystemLock.findOneAndUpdate(
        { _id: LOCK_DOC_ID },
        { $inc: { seq: 1 } },
        { upsert: true, session }
      );

      // 2. Re-read the lead inside the transaction and exit early if already allocated.
      const lead = await Lead.findById(leadId).session(session);
      if (!lead) {
        txOutcome = { found: false };
        return;
      }

      if (lead.status === "ALLOCATED") {
        const existingAssignments = await Assignment.find({
          leadId: lead._id,
        }).session(session);
        txOutcome = {
          found: true,
          alreadyAllocated: true,
          status: "ALLOCATED",
          pendingReason: null,
          assignedProviderIds: existingAssignments.map((a) =>
            String(a.providerId)
          ),
        };
        return;
      }

      // Defensive idempotency check in case assignments exist on a retried lead.
      const existingAssignments = await Assignment.find({
        leadId: lead._id,
      }).session(session);
      if (existingAssignments.length > 0) {
        await Lead.updateOne(
          { _id: lead._id },
          { $set: { status: "ALLOCATED", pendingReason: null } },
          { session }
        );
        txOutcome = {
          found: true,
          alreadyAllocated: true,
          status: "ALLOCATED",
          pendingReason: null,
          assignedProviderIds: existingAssignments.map((a) =>
            String(a.providerId)
          ),
        };
        return;
      }

      // 3. Load service and eligibility rules sequentially.
      const service = await Service.findById(lead.serviceId).session(session);
      if (!service) {
        const reason = "Service configuration not found";
        await Lead.updateOne(
          { _id: lead._id },
          { $set: { status: "PENDING", pendingReason: reason } },
          { session }
        );
        txOutcome = {
          found: true,
          status: "PENDING",
          pendingReason: reason,
          assignedProviderIds: [],
        };
        return;
      }

      const rules = await ServiceEligibility.find({ serviceId: service._id })
        .sort({ role: 1, poolOrder: 1 })
        .session(session);

      const mandatoryRules = rules.filter((r) => r.role === "MANDATORY");
      const mandatoryIds = new Set(
        mandatoryRules.map((r) => String(r.providerId))
      );
      // Mandatory providers must never be picked a second time from the pool.
      const poolRules = rules
        .filter(
          (r) => r.role === "POOL" && !mandatoryIds.has(String(r.providerId))
        )
        .sort((a, b) => (a.poolOrder ?? 0) - (b.poolOrder ?? 0));

      const candidateIds = rules.map((r) => r.providerId);
      const providers = await Provider.find({
        _id: { $in: candidateIds },
      }).session(session);

      // 4. Lazily reset monthly quota inside the lock when IST YYYY-MM changes.
      const currentPeriod = getCurrentISTPeriod();
      const providerMap = new Map();
      for (const prov of providers) {
        if (prov.quotaPeriod !== currentPeriod) {
          await Provider.updateOne(
            { _id: prov._id, quotaPeriod: { $ne: currentPeriod } },
            { $set: { usedQuota: 0, quotaPeriod: currentPeriod } },
            { session }
          );
          prov.usedQuota = 0;
          prov.quotaPeriod = currentPeriod;
        }
        providerMap.set(String(prov._id), prov);
      }

      // 5. Verify all mandatory providers are active and have remaining quota.
      const mandatoryProviders = [];
      for (const rule of mandatoryRules) {
        const prov = providerMap.get(String(rule.providerId));
        if (!prov) {
          const reason = `Mandatory provider record missing for ${service.name}`;
          await Lead.updateOne(
            { _id: lead._id },
            { $set: { status: "PENDING", pendingReason: reason } },
            { session }
          );
          txOutcome = {
            found: true,
            status: "PENDING",
            pendingReason: reason,
            assignedProviderIds: [],
          };
          return;
        }
        if (!prov.isActive || prov.subscriptionStatus !== "ACTIVE") {
          const reason = `Mandatory provider ${prov.name} (${prov.code}) is inactive`;
          await Lead.updateOne(
            { _id: lead._id },
            { $set: { status: "PENDING", pendingReason: reason } },
            { session }
          );
          txOutcome = {
            found: true,
            status: "PENDING",
            pendingReason: reason,
            assignedProviderIds: [],
          };
          return;
        }
        if (prov.usedQuota >= prov.monthlyQuota) {
          const reason = `Mandatory provider ${prov.name} (${prov.code}) has exhausted monthly quota (${prov.usedQuota}/${prov.monthlyQuota})`;
          await Lead.updateOne(
            { _id: lead._id },
            { $set: { status: "PENDING", pendingReason: reason } },
            { session }
          );
          txOutcome = {
            found: true,
            status: "PENDING",
            pendingReason: reason,
            assignedProviderIds: [],
          };
          return;
        }
        mandatoryProviders.push(prov);
      }

      // 6. Pick remaining pool providers via persistent rotation cursor.
      const neededFromPool = 3 - mandatoryProviders.length;
      const { pickedRules, lastPoolOrder } = pickPoolProviders(
        poolRules,
        providerMap,
        service.rotationCursor,
        neededFromPool
      );

      if (pickedRules.length < neededFromPool) {
        const reason = `Insufficient eligible pool providers for ${service.name}: needed ${neededFromPool}, available ${pickedRules.length}`;
        await Lead.updateOne(
          { _id: lead._id },
          { $set: { status: "PENDING", pendingReason: reason } },
          { session }
        );
        txOutcome = {
          found: true,
          status: "PENDING",
          pendingReason: reason,
          assignedProviderIds: [],
        };
        return;
      }

      const poolProviders = pickedRules.map((r) =>
        providerMap.get(String(r.providerId))
      );
      const chosenProviders = [...mandatoryProviders, ...poolProviders];

      // 7. Atomically increment quotas, create assignments & pending notifications,
      //    advance the service rotation cursor, and mark the lead ALLOCATED.
      for (const prov of chosenProviders) {
        const quotaUpdate = await Provider.updateOne(
          {
            _id: prov._id,
            isActive: true,
            subscriptionStatus: "ACTIVE",
            usedQuota: { $lt: prov.monthlyQuota },
          },
          {
            $inc: { usedQuota: 1, totalLeadsReceived: 1 },
          },
          { session }
        );

        if (quotaUpdate.modifiedCount !== 1) {
          throw new Error(
            `Conditional quota update failed for provider ${prov.code}`
          );
        }

        const [assignmentDoc] = await Assignment.create(
          [
            {
              leadId: lead._id,
              providerId: prov._id,
              serviceId: service._id,
            },
          ],
          { session }
        );

        await Notification.create(
          [
            {
              leadId: lead._id,
              providerId: prov._id,
              assignmentId: assignmentDoc._id,
              recipientEmail: prov.email,
              status: "PENDING",
            },
          ],
          { session }
        );
      }

      if (pickedRules.length > 0) {
        await Service.updateOne(
          { _id: service._id },
          { $set: { rotationCursor: lastPoolOrder } },
          { session }
        );
      }

      await Lead.updateOne(
        { _id: lead._id },
        { $set: { status: "ALLOCATED", pendingReason: null } },
        { session }
      );

      txOutcome = {
        found: true,
        alreadyAllocated: false,
        status: "ALLOCATED",
        pendingReason: null,
        assignedProviderIds: chosenProviders.map((p) => String(p._id)),
      };
    });
  } finally {
    await session.endSession();
  }

  if (!txOutcome || !txOutcome.found) {
    return { found: false, status: "NOT_FOUND", assignedProviders: [], notifications: [] };
  }

  const assignedProviders =
    txOutcome.assignedProviderIds.length > 0
      ? await Provider.find({ _id: { $in: txOutcome.assignedProviderIds } })
          .select("code name email usedQuota monthlyQuota totalLeadsReceived")
          .sort({ code: 1 })
          .lean()
      : [];

  // Send notifications strictly after transaction commit.
  let notifications = [];
  if (txOutcome.status === "ALLOCATED") {
    notifications = await deliverNotificationsForLead(leadId);
  }

  const freshLead = await Lead.findById(leadId).lean();

  return {
    found: true,
    alreadyAllocated: Boolean(txOutcome.alreadyAllocated),
    lead: freshLead,
    assignedProviders,
    notifications,
  };
}
