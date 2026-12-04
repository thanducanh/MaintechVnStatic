// 📍 File: src/lib/erp-db-state.ts
// Tự động theo dõi lịch bật/tắt DB trên server (Tắt 01:00 sáng — Bật 08:00 sáng GMT+7) + ping thực tế PostgreSQL

import { prisma } from "@/lib/prisma";

export type DbMode = "LIVE" | "SHUTTING_DOWN" | "READ_ONLY";

function getVietnamClock() {
  const now = new Date();
  // Convert to UTC+7 (Asia/Ho_Chi_Minh) deterministically regardless of server timezone
  const vnMs = now.getTime() + 7 * 60 * 60 * 1000;
  const vnDate = new Date(vnMs);
  const hour = vnDate.getUTCHours();
  const minute = vnDate.getUTCMinutes();
  const totalMinutes = hour * 60 + minute;
  return { hour, minute, totalMinutes };
}

export async function checkDbHealth(): Promise<{
  online: boolean;
  mode: DbMode;
  readOnlyForced: boolean;
  minutesUntilShutdown: number | null;
  scheduleLabel: string;
  message: string;
  checkedAt: string;
}> {
  const checkedAt = new Date().toISOString();
  const { totalMinutes } = getVietnamClock();
  const scheduleLabel = "08:00 – 01:00 (GMT+7)";

  // Cảnh báo tự động 30 phút trước giờ tắt 01:00 sáng (từ 00:30 đến 00:59)
  const isPreShutdownWindow = totalMinutes >= 30 && totalMinutes < 60;
  const minutesUntilShutdown = isPreShutdownWindow ? 60 - totalMinutes : null;

  // Khung giờ nghỉ định kỳ của DB: 01:00 -> 08:00 sáng
  const isScheduledOffWindow = totalMinutes >= 60 && totalMinutes < 8 * 60;

  const readOnlyForced =
    process.env.ERP_READONLY === "true" || !process.env.DATABASE_URL;

  if (readOnlyForced) {
    return {
      online: false,
      mode: "READ_ONLY",
      readOnlyForced: true,
      minutesUntilShutdown: null,
      scheduleLabel,
      message:
        "Máy chủ DB nội bộ đang nghỉ (lịch tự tắt 01:00 – bật 08:00 sáng). Đang ở chế độ CHỈ XEM, không cho phép chỉnh sửa.",
      checkedAt,
    };
  }

  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("DB_PING_TIMEOUT")), 2000)
      ),
    ]);

    if (isPreShutdownWindow) {
      return {
        online: true,
        mode: "SHUTTING_DOWN",
        readOnlyForced: false,
        minutesUntilShutdown,
        scheduleLabel,
        message: `Máy chủ DB sẽ tự động TẮT lúc 01:00 sáng (còn khoảng ${minutesUntilShutdown} phút). Vui lòng lưu công việc đang làm — sau 01:00 hệ thống sẽ chuyển sang chế độ CHỈ XEM đến 08:00 sáng!`,
        checkedAt,
      };
    }

    return {
      online: true,
      mode: "LIVE",
      readOnlyForced: false,
      minutesUntilShutdown: null,
      scheduleLabel,
      message:
        "DB nội bộ đã BẬT (hoạt động 08:00 – 01:00 sáng) — Đã mở khóa toàn quyền thêm, sửa, duyệt & tương tác.",
      checkedAt,
    };
  } catch {
    return {
      online: false,
      mode: "READ_ONLY",
      readOnlyForced: false,
      minutesUntilShutdown: null,
      scheduleLabel,
      message: isScheduledOffWindow
        ? "Máy chủ DB đang TẮT theo lịch (01:00 – 08:00 sáng). Hiện chỉ được XEM dữ liệu, tự động mở khóa chỉnh sửa lúc 08:00 sáng!"
        : "Máy chủ DB nội bộ hiện đang TẮT. Hệ thống tạm chuyển sang chế độ CHỈ XEM cho đến khi DB bật lại!",
      checkedAt,
    };
  }
}
