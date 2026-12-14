// 📍 File: src/app/api/admin/db-status/route.ts
import { NextResponse } from "next/server";
import { checkDbHealth } from "@/lib/erp-db-state";
import { ensureServerScheduleTicker } from "@/lib/push-service";

export const dynamic = "force-dynamic";

export async function GET() {
  ensureServerScheduleTicker();
  const status = await checkDbHealth();
  return NextResponse.json(status);
}
