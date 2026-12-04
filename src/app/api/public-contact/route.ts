import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim();
    const phone = String(body?.phone || "").trim();
    const company = String(body?.company || "").trim();
    const message = String(body?.message || "").trim();

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (process.env.DATABASE_URL) {
      await prisma.contactMessage.create({
        data: { name, email, phone, company, message, status: "Mới" },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/public-contact error:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
