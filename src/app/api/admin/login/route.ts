import { NextRequest, NextResponse } from "next/server";
import { encrypt } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUsername = String(body?.username || "");
    const password = String(body?.password || "");
    const remember = Boolean(body?.remember);

    if (!rawUsername.trim() || !password) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ thông tin" },
        { status: 400 }
      );
    }

    const username = rawUsername.trim().toLowerCase();

    let user = await prisma.adminUser.findUnique({ where: { username } });

    if (!user) {
      if (username === "admin" && (password === "Admin123" || password === "Admin@123456")) {
        const hash = await bcrypt.hash(password, 10);
        user = await prisma.adminUser.create({
          data: { username: "admin", passwordHash: hash },
        });
      } else {
        return NextResponse.json({ error: "Sai tên đăng nhập" }, { status: 401 });
      }
    } else {
      if (!user.isActive) {
        return NextResponse.json({ error: "Tài khoản này đang bị tạm khóa!" }, { status: 403 });
      }
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return NextResponse.json({ error: "Sai mật khẩu" }, { status: 401 });
      }
    }

    const expiresIn = remember ? "30d" : "24h";
    const session = await encrypt(
      {
        user: {
          id: user.id,
          username: user.username,
          fullName: user.fullName || user.username,
          role: user.username === "admin" ? "SUPER_ADMIN" : user.role,
          permissions: user.username === "admin" ? "all" : user.permissions,
        },
      },
      expiresIn
    );

    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const origin = req.headers.get("origin") || req.headers.get("referer") || "";
    const isHttps = forwardedProto === "https" || origin.startsWith("https://");
    const maxAge = remember ? 30 * 24 * 60 * 60 : 24 * 60 * 60;

    const res = NextResponse.json({ success: true });
    res.cookies.set("session", session, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge,
    });
    return res;
  } catch (err: any) {
    console.error("POST /api/admin/login error:", err);
    return NextResponse.json(
      { error: `[Lỗi Hệ Thống]: ${err?.message || "Không rõ nguyên nhân"}` },
      { status: 500 }
    );
  }
}
