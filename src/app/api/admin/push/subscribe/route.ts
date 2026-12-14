import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { getVapidKeys, ensureServerScheduleTicker } from "@/lib/push-service";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    ensureServerScheduleTicker();
    const { publicKey } = await getVapidKeys();
    const count = await prisma.pushSubscription.count({
      where: {
        OR: [
          ...(session.user.id ? [{ userId: Number(session.user.id) }] : []),
          { username: String(session.user.username || "") },
        ],
      },
    });

    return NextResponse.json({
      success: true,
      publicKey,
      deviceCount: count,
    });
  } catch (err: any) {
    console.error("GET /api/admin/push/subscribe error:", err);
    return NextResponse.json({ error: "Không thể lấy cấu hình thông báo đẩy" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json();
    const endpoint = String(body?.endpoint || "").trim();
    const p256dh = String(body?.keys?.p256dh || "").trim();
    const auth = String(body?.keys?.auth || "").trim();
    const deviceLabel = String(body?.deviceLabel || "").trim().slice(0, 120) || null;

    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json({ error: "Thiếu thông tin đăng ký thiết bị!" }, { status: 400 });
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      update: {
        p256dh,
        auth,
        userId: session.user.id ? Number(session.user.id) : null,
        username: String(session.user.username || ""),
        deviceLabel,
      },
      create: {
        endpoint,
        p256dh,
        auth,
        userId: session.user.id ? Number(session.user.id) : null,
        username: String(session.user.username || ""),
        deviceLabel,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("POST /api/admin/push/subscribe error:", err);
    return NextResponse.json({ error: "Không thể lưu đăng ký thiết bị" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const endpoint = String(body?.endpoint || "").trim();
    if (endpoint) {
      await prisma.pushSubscription.deleteMany({ where: { endpoint } });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/push/subscribe error:", err);
    return NextResponse.json({ error: "Không thể hủy đăng ký thông báo" }, { status: 500 });
  }
}
