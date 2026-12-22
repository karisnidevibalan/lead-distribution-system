import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { dbConnect } from "../lib/db.js";
import { resetDemoData } from "../lib/seedData.js";
import {
  Assignment,
  Lead,
  Notification,
  Provider,
  Service,
  ServiceEligibility,
} from "../models/index.js";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
} else if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const argUrl = process.argv.find((a) => a.startsWith("--url="))?.slice(6);
const BASE_URL = (argUrl || process.env.BASE_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);

async function postLead(payload) {
  const res = await fetch(`${BASE_URL}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function main() {
  console.log(`Target API: ${BASE_URL}`);
  await dbConnect();

  console.log("Resetting demo data for deterministic concurrency test...");
  await resetDemoData();

  // 1. Fire 20 parallel unique requests across S1, S2, S3.
  //    7x S1 + 6x S3 = 13 requests requiring mandatory P1 (quota 10),
  //    so some leads MUST stay PENDING with a reason while P1 hits exactly 10.
  const servicesCycle = ["S1", "S2", "S3"];
  const burst20Payloads = Array.from({ length: 20 }, (_, idx) => {
    const num = idx + 1;
    const serviceCode = servicesCycle[idx % 3];
    return {
      customerName: `Parallel Customer ${num}`,
      mobile: `90000000${String(num).padStart(2, "0")}`,
      city: "Hyderabad",
      serviceCode,
      description: `Concurrent test lead #${num} for ${serviceCode}`,
    };
  });

  console.log("Firing 20 parallel unique POST /api/leads requests...");
  const t0 = Date.now();
  const burst20Results = await Promise.all(burst20Payloads.map(postLead));
  const burst20Ms = Date.now() - t0;

  const burst20StatusCounts = burst20Results.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});
  console.log(`Burst 1 finished in ${burst20Ms}ms. HTTP status counts:`, burst20StatusCounts);
  assert(
    burst20StatusCounts[201] === 20,
    `Expected all 20 unique leads to return HTTP 201 (ALLOCATED or PENDING), got ${JSON.stringify(burst20StatusCounts)}`
  );

  // 2. Fire 5 identical parallel requests for S2 (same mobile + same service).
  const identicalPayload = {
    customerName: "Duplicate Storm User",
    mobile: "8888888888",
    city: "Chennai",
    serviceCode: "S2",
    description: "Simultaneous duplicate enquiry check",
  };

  console.log("Firing 5 identical parallel POST /api/leads requests...");
  const t1 = Date.now();
  const burst5Results = await Promise.all(
    Array.from({ length: 5 }, () => postLead(identicalPayload))
  );
  const burst5Ms = Date.now() - t1;

  const burst5StatusCounts = burst5Results.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});
  console.log(`Burst 2 finished in ${burst5Ms}ms. HTTP status counts:`, burst5StatusCounts);
  assert(
    burst5StatusCounts[201] === 1 && burst5StatusCounts[409] === 4,
    `Expected 1x 201 and 4x 409 for 5 identical requests, got ${JSON.stringify(burst5StatusCounts)}`
  );

  // 3. Verify database invariants directly in MongoDB.
  const [providers, services, leads, assignments, notifications, rules] =
    await Promise.all([
      Provider.find({}).sort({ code: 1 }).lean(),
      Service.find({}).sort({ code: 1 }).lean(),
      Lead.find({}).lean(),
      Assignment.find({}).lean(),
      Notification.find({}).lean(),
      ServiceEligibility.find({}).lean(),
    ]);

  const serviceById = new Map(services.map((s) => [String(s._id), s]));
  const providerById = new Map(providers.map((p) => [String(p._id), p]));

  const mandatoryByServiceId = new Map();
  for (const r of rules) {
    if (r.role === "MANDATORY") {
      const key = String(r.serviceId);
      if (!mandatoryByServiceId.has(key)) {
        mandatoryByServiceId.set(key, []);
      }
      mandatoryByServiceId.get(key).push(String(r.providerId));
    }
  }

  // Check total leads: 20 unique + 1 from the 5 identical = 21.
  assert(leads.length === 21, `Expected 21 leads in DB, found ${leads.length}`);

  // Check duplicate (mobile, serviceId) uniqueness.
  const mobileServicePairs = new Set(
    leads.map((l) => `${l.mobile}:${String(l.serviceId)}`)
  );
  assert(
    mobileServicePairs.size === leads.length,
    "Found duplicate (mobile, serviceId) in leads collection"
  );

  // Check duplicate (leadId, providerId) uniqueness.
  const leadProviderPairs = new Set(
    assignments.map((a) => `${String(a.leadId)}:${String(a.providerId)}`)
  );
  assert(
    leadProviderPairs.size === assignments.length,
    "Found duplicate (leadId, providerId) in assignments collection"
  );

  // Check every lead has either 3 assignments (ALLOCATED) or 0 (PENDING with reason).
  const assignmentsByLead = new Map();
  for (const a of assignments) {
    const key = String(a.leadId);
    if (!assignmentsByLead.has(key)) {
      assignmentsByLead.set(key, []);
    }
    assignmentsByLead.get(key).push(a);
  }

  let allocatedCount = 0;
  let pendingCount = 0;
  for (const lead of leads) {
    const leadAssignments = assignmentsByLead.get(String(lead._id)) || [];
    if (lead.status === "ALLOCATED") {
      allocatedCount += 1;
      assert(
        leadAssignments.length === 3,
        `Lead ${lead._id} is ALLOCATED but has ${leadAssignments.length} assignments`
      );
      assert(
        !lead.pendingReason,
        `Lead ${lead._id} is ALLOCATED but still has pendingReason`
      );
      const requiredMandatory =
        mandatoryByServiceId.get(String(lead.serviceId)) || [];
      const assignedIds = new Set(
        leadAssignments.map((a) => String(a.providerId))
      );
      for (const reqId of requiredMandatory) {
        assert(
          assignedIds.has(reqId),
          `Lead ${lead._id} (${lead.serviceCode}) missing mandatory provider ${providerById.get(reqId)?.code}`
        );
      }
    } else if (lead.status === "PENDING") {
      pendingCount += 1;
      assert(
        leadAssignments.length === 0,
        `Lead ${lead._id} is PENDING but has ${leadAssignments.length} partial assignments`
      );
      assert(
        Boolean(lead.pendingReason),
        `Lead ${lead._id} is PENDING without pendingReason`
      );
    } else {
      throw new Error(`Unexpected lead status: ${lead.status}`);
    }
  }

  // Check every provider quota matches exact Assignment count and never exceeds monthlyQuota.
  const assignmentsByProvider = new Map();
  for (const a of assignments) {
    const key = String(a.providerId);
    assignmentsByProvider.set(key, (assignmentsByProvider.get(key) || 0) + 1);
  }

  console.log("\nProvider Quotas After Concurrent Test:");
  for (const prov of providers) {
    const actualAssignments = assignmentsByProvider.get(String(prov._id)) || 0;
    assert(
      prov.usedQuota >= 0 && prov.usedQuota <= prov.monthlyQuota,
      `Provider ${prov.code} quota out of bounds: ${prov.usedQuota}/${prov.monthlyQuota}`
    );
    assert(
      prov.usedQuota === actualAssignments,
      `Provider ${prov.code} usedQuota (${prov.usedQuota}) !== assignments count (${actualAssignments})`
    );
    assert(
      prov.totalLeadsReceived === actualAssignments,
      `Provider ${prov.code} totalLeadsReceived (${prov.totalLeadsReceived}) !== assignments count (${actualAssignments})`
    );
    console.log(
      `  ${prov.code} (${prov.name}): used=${prov.usedQuota}/${prov.monthlyQuota}, totalLeads=${prov.totalLeadsReceived}`
    );
  }

  console.log("\nService Rotation Cursors:");
  for (const svc of services) {
    console.log(
      `  ${svc.code} (${svc.name}): rotationCursor=${svc.rotationCursor}`
    );
  }

  assert(
    notifications.length === allocatedCount * 3,
    `Expected ${allocatedCount * 3} notifications, found ${notifications.length}`
  );
  assert(
    pendingCount > 0,
    "Expected at least one PENDING lead after P1 hit quota 10"
  );

  console.log(
    `\nALL CONCURRENCY INVARIANTS PASSED: totalLeads=${leads.length}, allocated=${allocatedCount}, pending=${pendingCount}, assignments=${assignments.length}, notifications=${notifications.length}`
  );
  console.log(
    "Service codes mapped:",
    Array.from(serviceById.values())
      .map((s) => s.code)
      .join(", ")
  );
}

main()
  .catch((err) => {
    console.error("CONCURRENCY PROOF FAILED:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
