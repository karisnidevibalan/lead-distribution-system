import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Lead, Service } from "@/models/index";
import { leadInputSchema } from "@/lib/validation";
import { allocateLeadById } from "@/lib/allocateLead";

/**
 * POST /api/leads
 * Step 1: Validate input and insert the lead as PENDING so it is never lost.
 *         A duplicate (mobile, serviceId) returns HTTP 409 via unique index.
 * Step 2: Run transactional allocation (3 providers or 0 with pendingReason).
 * Step 3: Dispatch simulated email notifications outside the transaction.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const parsed = leadInputSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] || "form";
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      { error: "Validation failed", fieldErrors },
      { status: 400 }
    );
  }

  const { customerName, mobile, city, serviceCode, description } = parsed.data;

  try {
    await dbConnect();

    const service = await Service.findOne({ code: serviceCode }).lean();
    if (!service) {
      return NextResponse.json(
        { error: `Unknown serviceCode "${serviceCode}". Run seed first.` },
        { status: 400 }
      );
    }

    // Step 1: Save lead independently as PENDING before attempting allocation.
    let lead;
    try {
      lead = await Lead.create({
        customerName,
        mobile,
        city,
        serviceId: service._id,
        serviceCode: service.code,
        description,
        status: "PENDING",
        pendingReason: null,
      });
    } catch (err) {
      // MongoDB E11000 duplicate key error on (mobile, serviceId) compound index.
      if (err?.code === 11000) {
        return NextResponse.json(
          {
            error: `Duplicate enquiry: mobile ${mobile} has already submitted an enquiry for ${service.name}.`,
            code: "DUPLICATE_LEAD",
          },
          { status: 409 }
        );
      }
      throw err;
    }

    // Step 2 & 3: Transactional allocation + post-commit simulated notifications.
    const allocation = await allocateLeadById(lead._id);

    return NextResponse.json(
      {
        lead: {
          id: String(allocation.lead._id),
          customerName: allocation.lead.customerName,
          mobile: allocation.lead.mobile,
          city: allocation.lead.city,
          serviceCode: allocation.lead.serviceCode,
          serviceName: service.name,
          description: allocation.lead.description,
          status: allocation.lead.status,
          pendingReason: allocation.lead.pendingReason,
          createdAt: allocation.lead.createdAt,
        },
        assignedProviders: allocation.assignedProviders.map((p) => ({
          id: String(p._id),
          code: p.code,
          name: p.name,
          email: p.email,
          usedQuota: p.usedQuota,
          monthlyQuota: p.monthlyQuota,
        })),
        notifications: allocation.notifications,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/leads error:", err);
    return NextResponse.json(
      { error: "Failed to process enquiry", details: err.message },
      { status: 500 }
    );
  }
}
