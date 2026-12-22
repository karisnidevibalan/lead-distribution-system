import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Service, Provider } from "@/models/index";

/**
 * Health check endpoint used during Phase 2 deployment to confirm
 * Next.js API routes and MongoDB Atlas connectivity work end-to-end.
 */
export async function GET() {
  try {
    await dbConnect();
    const [services, providers] = await Promise.all([
      Service.countDocuments(),
      Provider.countDocuments(),
    ]);

    return NextResponse.json({
      ok: true,
      db: "connected",
      services,
      providers,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        db: "error",
        error: err.message,
      },
      { status: 503 }
    );
  }
}
