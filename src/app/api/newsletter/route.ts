import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ email hợp lệ!" },
        { status: 400 }
      );
    }

    if (!process.env.DATABASE_URL) {
      const erpUrl = process.env.ERP_API_URL;
      if (erpUrl) {
        await fetch(`${erpUrl.replace(/\/$/, "")}/api/newsletter`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
          signal: AbortSignal.timeout(2500),
        }).catch(() => {});
      }
      return NextResponse.json({ success: true, mode: "cloud-public" });
    }

    await prisma.contactMessage.create({
      data: {
        name: "Đăng ký Newsletter",
        phone: "—",
        email,
        company: "Website Footer",
        message: "Khách hàng đăng ký nhận bản tin kỹ thuật mới nhất từ Maintech Vietnam.",
        status: "Mới",
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/newsletter error:", err);
    return NextResponse.json(
      { error: "Không thể đăng ký lúc này, vui lòng thử lại sau!" },
      { status: 500 }
    );
  }
}
