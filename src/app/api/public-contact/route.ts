// 📍 File: src/app/api/public-contact/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Lớp 3: In-memory Rate Limiter theo IP (tối đa 3 lần gửi / 10 phút / IP)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 3;
const ipHits = new Map<string, number[]>();

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryMinutes: number } {
  const now = Date.now();
  const prev = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = prev[0];
    const retryMinutes = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 60000));
    ipHits.set(ip, prev);
    return { allowed: false, retryMinutes };
  }
  prev.push(now);
  ipHits.set(ip, prev);
  return { allowed: true, retryMinutes: 0 };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Lớp 1: Honeypot (bẫy bot tàng hình) — nếu bot tự điền ô ẩn -> chặn âm thầm
    const honeypot = String(body?.website_url || "").trim();
    if (honeypot.length > 0) {
      return NextResponse.json({ success: true });
    }

    // Lớp 2: Time-Trap — chặn bot gửi tự động quá nhanh (< 2 giây từ lúc mở form)
    const elapsedMs = Number(body?.elapsedMs || 0);
    if (Number.isFinite(elapsedMs) && elapsedMs > 0 && elapsedMs < 2000) {
      return NextResponse.json(
        { error: "Thao tác quá nhanh. Vui lòng kiểm tra lại thông tin và thử gửi lại!" },
        { status: 400 }
      );
    }

    // Lớp 4: Kiểm tra xác thực người thật (Tôi không phải là người máy)
    const challengeA = Number(body?.challengeA);
    const challengeB = Number(body?.challengeB);
    const humanAnswer = Number(body?.humanAnswer);
    const humanChecked = Boolean(body?.humanChecked);
    if (
      !humanChecked ||
      !Number.isFinite(challengeA) ||
      !Number.isFinite(challengeB) ||
      humanAnswer !== challengeA + challengeB
    ) {
      return NextResponse.json(
        { error: "Vui lòng xác nhận 'Tôi không phải là người máy' và nhập đúng kết quả!" },
        { status: 400 }
      );
    }

    // Lớp 3: Rate Limiting theo IP
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Bạn đã gửi quá nhiều yêu cầu liên tiếp. Vui lòng thử lại sau ${rate.retryMinutes} phút hoặc gọi Hotline 0918 458 399.`,
        },
        { status: 429 }
      );
    }

    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim();
    const phone = String(body?.phone || "").trim();
    const company = String(body?.company || body?.service_interest || "").trim();
    const message = String(body?.message || "").trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Vui lòng điền đầy đủ Họ tên, Email và Nội dung yêu cầu!" },
        { status: 400 }
      );
    }

    // Lưu vào PostgreSQL ERP (/admin/messages) nếu đang kết nối DB
    if (process.env.DATABASE_URL) {
      try {
        await prisma.contactMessage.create({
          data: { name, email, phone, company, message, status: "Mới" },
        });
      } catch (dbErr) {
        console.warn("ContactMessage DB fallback (DB offline/static):", dbErr);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/public-contact error:", err);
    return NextResponse.json(
      { error: "Không thể gửi yêu cầu lúc này. Vui lòng gọi Hotline 0918 458 399!" },
      { status: 500 }
    );
  }
}
