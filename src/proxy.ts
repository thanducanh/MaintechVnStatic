import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secretKey = process.env.JWT_SECRET || "maintech-dev-fallback-secret-change-me";
const key = new TextEncoder().encode(secretKey);

const ROUTE_PERMISSION_MAP: Record<string, string> = {
  "/admin/messages": "messages",
  "/admin/crm": "crm",
  "/admin/finance": "finance",
  "/admin/documents": "documents",
  "/admin/staff": "staff",
  "/admin/media": "media",
  "/admin/trash": "trash",
};

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const appMode = (process.env.APP_MODE || "all").toLowerCase();

  // Mode 1: PUBLIC SERVER (Port 3001 / Vercel 24/7 Public Web)
  // Completely hide and block /admin and /api/admin with 404 Not Found
  const isPublicOnly = appMode === "public" || process.env.VERCEL === "1";
  if (isPublicOnly) {
    if (path === "/admin" || path.startsWith("/admin/") || path === "/api/admin" || path.startsWith("/api/admin/")) {
      return new NextResponse("Not Found", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-App-Mode": "public",
        },
      });
    }
    return NextResponse.next();
  }

  // Mode 2: ADMIN SERVER (Port 3002 / LAN & Tailscale VPN Only)
  // Redirect root "/" straight to "/admin"
  if (appMode === "admin" && path === "/") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // Global Read-Only Write Lock when DB is offline / ERP_READONLY=true (e.g. Vercel static viewer)
  const isReadOnlyMode =
    process.env.ERP_READONLY === "true" || !process.env.DATABASE_URL;
  if (
    isReadOnlyMode &&
    path.startsWith("/api/admin/") &&
    path !== "/api/admin/login" &&
    path !== "/api/admin/db-status" &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(request.method.toUpperCase())
  ) {
    return NextResponse.json(
      {
        code: "ERP_READ_ONLY",
        error:
          "🔒 Hệ thống đang ở chế độ CHỈ XEM (DB nội bộ đang tắt). Không thể thêm/sửa/xóa cho đến khi bật lại máy chủ DB!",
      },
      { status: 423 }
    );
  }

  if (path.startsWith("/admin")) {
    const session = request.cookies.get("session")?.value;

    if (path === "/admin/login") {
      if (session) {
        try {
          await jwtVerify(session, key, { algorithms: ["HS256"] });
          return NextResponse.redirect(new URL("/admin", request.url));
        } catch {}
      }
      return NextResponse.next();
    }

    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    try {
      const { payload } = await jwtVerify(session, key, { algorithms: ["HS256"] });
      const user = (payload as any)?.user || {};
      const isSuperAdmin = user.username === "admin" || user.role === "SUPER_ADMIN";
      const perms = String(user.permissions || "all")
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      // Only Super Admin can manage accounts
      if (path.startsWith("/admin/users") && !isSuperAdmin) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }

      // Only Super Admin & Manager can view executive training hub
      const isManagerOrAbove = isSuperAdmin || user.role === "MANAGER";
      if (path.startsWith("/admin/training") && !isManagerOrAbove) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }

      // Check per-module permission for non-super-admin
      if (!isSuperAdmin && !perms.includes("all")) {
        for (const [routePrefix, requiredPerm] of Object.entries(ROUTE_PERMISSION_MAP)) {
          if (path === routePrefix || path.startsWith(`${routePrefix}/`)) {
            if (!perms.includes(requiredPerm)) {
              return NextResponse.redirect(new URL("/admin", request.url));
            }
          }
        }
      }

      return NextResponse.next();
    } catch {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/admin/:path*", "/api/admin/:path*"],
};
