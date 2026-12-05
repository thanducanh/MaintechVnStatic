// 📍 File: src/app/api/public-contact/route.ts
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const CHALLENGE_SECRET =
  process.env.JWT_SECRET || "maintech-anti-spam-hmac-secret-2026";
const CHALLENGE_TTL_MS = 15 * 60 * 1000; // Hết hạn sau 15 phút
const MIN_HUMAN_FILL_MS = 2000; // Tối thiểu 2 giây mới được gửi

// Lớp 3: Rate Limiting theo IP (tối đa 3 lần gửi / 10 phút / IP)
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
    const retryMinutes = Math.max(
      1,
      Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 60000)
    );
    ipHits.set(ip, prev);
    return { allowed: false, retryMinutes };
  }
  prev.push(now);
  ipHits.set(ip, prev);
  return { allowed: true, retryMinutes: 0 };
}

function signChallenge(a: number, b: number, issuedAt: number): string {
  const payload = `${a}:${b}:${issuedAt}`;
  const sig = crypto
    .createHmac("sha256", CHALLENGE_SECRET)
    .update(payload)
    .digest("hex");
  return `${payload}:${sig}`;
}

function verifyChallengeToken(
  token: string,
  answer: number
): { ok: boolean; reason?: string } {
  const parts = String(token || "").split(":");
  if (parts.length !== 4) return { ok: false, reason: "INVALID_TOKEN" };
  const [aStr, bStr, tsStr, sig] = parts;
  const a = Number(aStr);
  const b = Number(bStr);
  const issuedAt = Number(tsStr);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(issuedAt)) {
    return { ok: false, reason: "INVALID_PAYLOAD" };
  }

  const expectedSig = crypto
    .createHmac("sha256", CHALLENGE_SECRET)
    .update(`${a}:${b}:${issuedAt}`)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, reason: "BAD_SIGNATURE" };
  }

  const elapsed = Date.now() - issuedAt;
  if (elapsed < MIN_HUMAN_FILL_MS) {
    return { ok: false, reason: "TOO_FAST" };
  }
  if (elapsed > CHALLENGE_TTL_MS) {
    return { ok: false, reason: "EXPIRED" };
  }
  if (answer !== a + b) {
    return { ok: false, reason: "WRONG_ANSWER" };
  }
  return { ok: true };
}

// Cấp mã xác thực được ký bằng HMAC-SHA256 từ máy chủ (bot không thể tự bịa phép tính hay thời gian)
export async function GET() {
  const a = crypto.randomInt(2, 10);
  const b = crypto.randomInt(1, 9);
  const issuedAt = Date.now();
  const token = signChallenge(a, b, issuedAt);
  return NextResponse.json(
    { a, b, token },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Lớp 1: Honeypot (bẫy bot tàng hình)
    const honeypot = String(body?.website_url || "").trim();
    if (honeypot.length > 0) {
      return NextResponse.json({ success: true });
    }

    // Lớp 2 & 4: Xác thực chữ ký HMAC-SHA256 + Time-Trap server + Đáp án người thật
    const humanChecked = Boolean(body?.humanChecked);
    const humanAnswer = Number(String(body?.humanAnswer ?? "").trim());
    const challengeToken = String(body?.challengeToken || "");
    if (!humanChecked || !challengeToken) {
      return NextResponse.json(
        { error: "Vui lòng tick xác nhận 'Tôi không phải là người máy'!" },
        { status: 400 }
      );
    }

    const check = verifyChallengeToken(challengeToken, humanAnswer);
    if (!check.ok) {
      const msg =
        check.reason === "TOO_FAST"
          ? "Thao tác quá nhanh. Vui lòng kiểm tra lại thông tin rồi bấm gửi lại!"
          : check.reason === "EXPIRED"
          ? "Phiên xác thực đã hết hạn. Vui lòng bấm nút đổi phép tính mới!"
          : "Kết quả xác thực chưa chính xác. Vui lòng kiểm tra lại!";
      return NextResponse.json({ error: msg }, { status: 400 });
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
