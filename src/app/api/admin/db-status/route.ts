// 📍 File: src/app/api/admin/db-status/route.ts
import { NextResponse } from "next/server";
import { checkDbHealth } from "@/lib/erp-db-state";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await checkDbHealth();
  return NextResponse.json(status);
}
