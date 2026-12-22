import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import {
  Assignment,
  Provider,
  Service,
  ServiceEligibility,
} from "@/models/index";
import { getCurrentISTPeriod } from "@/lib/time";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseProviderPages(rawPages, defaultPage) {
  const map = new Map();
  if (!rawPages) return map;
  for (const entry of rawPages.split(",")) {
    const [code, pageStr] = entry.split(":");
    const parsed = Number.parseInt(pageStr, 10);
    if (code && Number.isFinite(parsed) && parsed >= 1) {
      map.set(code.trim().toUpperCase(), parsed);
    }
  }
  if (defaultPage >= 1) {
    map.set("__default__", defaultPage);
  }
  return map;
}

/**
 * GET /api/dashboard
 * Returns all 8 providers with services offered, quota stats, and paginated
 * received leads filtered by search text and service code.
 */
export async function GET(request) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const serviceFilter = (searchParams.get("service") || "ALL").trim().toUpperCase();
    const defaultPage = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1
    );
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "5", 10) || 5)
    );
    const pageMap = parseProviderPages(searchParams.get("pages"), defaultPage);

    const [services, providers, rules] = await Promise.all([
      Service.find({}).sort({ code: 1 }).lean(),
      Provider.find({}).sort({ code: 1 }).lean(),
      ServiceEligibility.find({}).lean(),
    ]);

    const serviceById = new Map(services.map((s) => [String(s._id), s]));
    const serviceNameByCode = new Map(services.map((s) => [s.code, s.name]));

    // Map each provider to the services they offer (sorted S1, S2, S3).
    const servicesByProvider = new Map();
    for (const rule of rules) {
      const svc = serviceById.get(String(rule.serviceId));
      if (!svc) continue;
      const key = String(rule.providerId);
      if (!servicesByProvider.has(key)) {
        servicesByProvider.set(key, []);
      }
      servicesByProvider.get(key).push({
        code: svc.code,
        name: svc.name,
        role: rule.role,
      });
    }
    for (const list of servicesByProvider.values()) {
      list.sort((a, b) => a.code.localeCompare(b.code));
    }

    // Build aggregation pipeline on Assignments joined with Leads so the dashboard
    // fetches filtered, newest-first leads for all 8 providers in a single DB round trip.
    const pipeline = [
      { $sort: { assignedAt: -1 } },
      {
        $lookup: {
          from: "leads",
          localField: "leadId",
          foreignField: "_id",
          as: "lead",
        },
      },
      { $unwind: "$lead" },
    ];

    const leadMatch = {};
    if (["S1", "S2", "S3"].includes(serviceFilter)) {
      leadMatch["lead.serviceCode"] = serviceFilter;
    }
    if (search) {
      const safeRegex = new RegExp(escapeRegex(search), "i");
      leadMatch.$or = [
        { "lead.customerName": safeRegex },
        { "lead.mobile": safeRegex },
        { "lead.city": safeRegex },
        { "lead.description": safeRegex },
      ];
    }
    if (Object.keys(leadMatch).length > 0) {
      pipeline.push({ $match: leadMatch });
    }

    pipeline.push({
      $group: {
        _id: "$providerId",
        totalMatching: { $sum: 1 },
        leads: {
          $push: {
            assignmentId: "$_id",
            leadId: "$lead._id",
            customerName: "$lead.customerName",
            mobile: "$lead.mobile",
            city: "$lead.city",
            serviceCode: "$lead.serviceCode",
            description: "$lead.description",
            receivedAt: "$assignedAt",
          },
        },
      },
    });

    const groupedLeads = await Assignment.aggregate(pipeline);
    const leadsByProviderId = new Map(
      groupedLeads.map((g) => [String(g._id), g])
    );

    const currentPeriod = getCurrentISTPeriod();

    const formattedProviders = providers.map((prov) => {
      const provKey = String(prov._id);
      const effectiveUsedQuota =
        prov.quotaPeriod === currentPeriod ? prov.usedQuota : 0;
      const remainingQuota = Math.max(0, prov.monthlyQuota - effectiveUsedQuota);

      const group = leadsByProviderId.get(provKey);
      const allMatchingLeads = group?.leads || [];
      const totalMatching = group?.totalMatching || 0;
      const totalPages = Math.max(1, Math.ceil(totalMatching / limit));
      const requestedPage = pageMap.get(prov.code) || defaultPage;
      const currentPage = Math.min(requestedPage, totalPages);
      const start = (currentPage - 1) * limit;

      const pagedLeads = allMatchingLeads.slice(start, start + limit).map((l) => ({
        assignmentId: String(l.assignmentId),
        leadId: String(l.leadId),
        customerName: l.customerName,
        mobile: l.mobile,
        city: l.city,
        serviceCode: l.serviceCode,
        serviceName: serviceNameByCode.get(l.serviceCode) || l.serviceCode,
        description: l.description,
        receivedAt: l.receivedAt,
      }));

      return {
        id: provKey,
        code: prov.code,
        name: prov.name,
        email: prov.email,
        isActive: prov.isActive,
        subscriptionStatus: prov.subscriptionStatus,
        servicesOffered: servicesByProvider.get(provKey) || [],
        monthlyQuota: prov.monthlyQuota,
        usedQuota: effectiveUsedQuota,
        remainingQuota,
        totalLeadsReceived: prov.totalLeadsReceived,
        quotaPeriod: currentPeriod,
        leads: pagedLeads,
        pagination: {
          page: currentPage,
          limit,
          totalMatching,
          totalPages,
        },
      };
    });

    return NextResponse.json(
      {
        providers: formattedProviders,
        services: services.map((s) => ({
          code: s.code,
          name: s.name,
          rotationCursor: s.rotationCursor,
        })),
        filters: {
          search,
          service: serviceFilter,
          limit,
        },
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json(
      { error: "Failed to load dashboard data", details: err.message },
      { status: 500 }
    );
  }
}
