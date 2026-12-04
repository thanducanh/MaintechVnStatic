import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    if (!process.env.DATABASE_URL) {
      const erpUrl = process.env.ERP_API_URL;
      if (erpUrl) {
        fetch(`${erpUrl.replace(/\/$/, "")}/api/track-visit`, {
          method: "POST",
          signal: AbortSignal.timeout(1500),
        }).catch(() => {});
      }
      return NextResponse.json({ success: true, mode: "cloud-public" });
    }

    const ipAddress =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = req.headers.get("user-agent")?.slice(0, 255) || "unknown";

    await prisma.visitorLog.create({
      data: {
        ipAddress,
        userAgent,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/track-visit error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
