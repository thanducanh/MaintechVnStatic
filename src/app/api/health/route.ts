import { NextResponse } from "next/server";

export async function GET() {
  const mode = (process.env.APP_MODE || "all").toLowerCase();
  return NextResponse.json(
    {
      ok: true,
      mode,
      service: mode === "admin" ? "maintech-admin-erp" : mode === "public" ? "maintech-public-web" : "maintech-unified",
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    }
  );
}
