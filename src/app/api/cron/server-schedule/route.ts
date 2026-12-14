import { NextRequest, NextResponse } from "next/server";
import { checkAndDispatchServerSchedule } from "@/lib/push-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const typeParam = searchParams.get("type");
    const force = searchParams.get("force") === "1";

    const forceType =
      force && (typeParam === "pre_shutdown" || typeParam === "online_ready")
        ? typeParam
        : undefined;

    const outcome = await checkAndDispatchServerSchedule(forceType);
    return NextResponse.json({
      success: true,
      ...outcome,
      checkedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("GET /api/cron/server-schedule error:", err);
    return NextResponse.json({ error: err?.message || "Schedule check failed" }, { status: 500 });
  }
}
