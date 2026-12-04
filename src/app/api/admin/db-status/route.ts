// 📍 File: src/app/api/admin/db-status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/actions/auth";
import {
  checkDbHealth,
  setShutdownNotice,
  exportReadOnlySnapshot,
} from "@/lib/erp-db-state";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await checkDbHealth();
  return NextResponse.json(status);
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }
    const user = (session as any)?.user || {};
    const isExec =
      user.username === "admin" ||
      user.role === "SUPER_ADMIN" ||
      user.role === "MANAGER";
    if (!isExec) {
      return NextResponse.json(
        { error: "Chỉ Ban Giám đốc / Quản lý mới được bật/tắt thông báo bảo trì DB!" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const action = String(body.action || "").toUpperCase();
    const actor = String(user.username || "admin");

    if (action === "PREPARE_SHUTDOWN") {
      const notice = setShutdownNotice(true, actor, body.message);
      let snapshot: Awaited<ReturnType<typeof exportReadOnlySnapshot>> | null = null;
      if (body.exportSnapshot !== false) {
        try {
          snapshot = await exportReadOnlySnapshot();
        } catch {}
      }
      return NextResponse.json({
        success: true,
        mode: "SHUTTING_DOWN",
        notice,
        snapshot,
        message:
          "Đã phát thông báo chuẩn bị tắt DB & chụp bản dự phòng tĩnh! Mọi người dùng ERP sẽ thấy cảnh báo ngay.",
      });
    }

    if (action === "CANCEL_SHUTDOWN" || action === "MARK_ONLINE") {
      const notice = setShutdownNotice(false, actor);
      const status = await checkDbHealth();
      return NextResponse.json({
        success: true,
        mode: status.mode,
        notice,
        message: "Đã tắt cảnh báo — Hệ thống DB đang Online và cho phép chỉnh sửa bình thường!",
      });
    }

    if (action === "EXPORT_SNAPSHOT") {
      const snapshot = await exportReadOnlySnapshot();
      return NextResponse.json({
        success: true,
        snapshot,
        message: `Đã chụp bản tĩnh mới nhất (${snapshot.counts.customers} KH, ${snapshot.counts.documents} giấy tờ, ${snapshot.counts.finances} phiếu tài chính)!`,
      });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ!" }, { status: 400 });
  } catch (err: any) {
    console.error("POST /api/admin/db-status error:", err);
    return NextResponse.json({ error: err?.message || "Lỗi cập nhật trạng thái DB" }, { status: 500 });
  }
}
