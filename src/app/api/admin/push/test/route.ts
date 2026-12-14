import { NextResponse } from "next/server";
import { getSession } from "@/actions/auth";
import { sendPushNotifications } from "@/lib/push-service";

export async function POST() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const result = await sendPushNotifications(
      {
        title: "🔔 Maintech ERP – Thông báo thử nghiệm",
        body: `Xin chào ${session.user.fullName || session.user.username}! Thiết bị của bạn đã kết nối nhận thông báo Real-time thành công.`,
        url: "/admin/messages",
        tag: `test-push-${Date.now()}`,
      },
      {
        userId: session.user.id ? Number(session.user.id) : undefined,
        username: String(session.user.username || ""),
      }
    );

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("POST /api/admin/push/test error:", err);
    return NextResponse.json({ error: "Không thể gửi thông báo thử nghiệm" }, { status: 500 });
  }
}
