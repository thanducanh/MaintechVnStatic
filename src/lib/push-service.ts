import * as webpush from "web-push";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";

const VAPID_SUBJECT = "mailto:mtv@maintechvn.com.vn";
const DEFAULT_NOTIFY_EMAIL = "mtv@maintechvn.com.vn";

let cachedVapid: { publicKey: string; privateKey: string } | null = null;

export async function getVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  if (cachedVapid) return cachedVapid;

  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    cachedVapid = {
      publicKey: process.env.VAPID_PUBLIC_KEY.trim(),
      privateKey: process.env.VAPID_PRIVATE_KEY.trim(),
    };
    return cachedVapid;
  }

  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: ["vapid_public_key", "vapid_private_key"] } },
  });
  const pub = rows.find((r) => r.key === "vapid_public_key")?.value;
  const priv = rows.find((r) => r.key === "vapid_private_key")?.value;

  if (pub && priv) {
    cachedVapid = { publicKey: pub, privateKey: priv };
    return cachedVapid;
  }

  const generated = webpush.generateVAPIDKeys();
  await prisma.$transaction([
    prisma.systemSetting.upsert({
      where: { key: "vapid_public_key" },
      update: { value: generated.publicKey },
      create: { key: "vapid_public_key", value: generated.publicKey },
    }),
    prisma.systemSetting.upsert({
      where: { key: "vapid_private_key" },
      update: { value: generated.privateKey },
      create: { key: "vapid_private_key", value: generated.privateKey },
    }),
  ]);

  cachedVapid = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
  };
  return cachedVapid;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
  badge?: string;
}

export async function sendPushNotifications(
  payload: PushPayload,
  filter?: { userId?: number; username?: string }
): Promise<{ sent: number; failed: number; total: number }> {
  try {
    const { publicKey, privateKey } = await getVapidKeys();
    webpush.setVapidDetails(VAPID_SUBJECT, publicKey, privateKey);

    const whereClause: any = {};
    if (filter?.userId || filter?.username) {
      whereClause.OR = [
        ...(filter.userId ? [{ userId: filter.userId }] : []),
        ...(filter.username ? [{ username: filter.username }] : []),
      ];
    }

    const subs = await prisma.pushSubscription.findMany({ where: whereClause });
    if (subs.length === 0) {
      return { sent: 0, failed: 0, total: 0 };
    }

    const bodyJson = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || "/admin",
      tag: payload.tag || `maintech-${Date.now()}`,
      icon: payload.icon || "/icons/icon-192.png",
      badge: payload.badge || "/icons/icon-192.png",
    });

    let sent = 0;
    let failed = 0;
    const staleIds: number[] = [];

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            bodyJson,
            { TTL: 3600 }
          );
          sent += 1;
        } catch (err: any) {
          failed += 1;
          const code = err?.statusCode;
          if (code === 404 || code === 410) {
            staleIds.push(sub.id);
          }
        }
      })
    );

    if (staleIds.length > 0) {
      await prisma.pushSubscription.deleteMany({
        where: { id: { in: staleIds } },
      }).catch(() => {});
    }

    return { sent, failed, total: subs.length };
  } catch (err) {
    console.error("sendPushNotifications error:", err);
    return { sent: 0, failed: 0, total: 0 };
  }
}

export async function sendCompanyEmailAlert(opts: {
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT) || 587;
  const notifyTo = process.env.NOTIFY_EMAIL || DEFAULT_NOTIFY_EMAIL;

  if (!host || !user || !pass) {
    return { sent: false, reason: "SMTP_NOT_CONFIGURED" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `Maintech Vietnam Web <${user}>`,
      to: notifyTo,
      replyTo: opts.replyTo || undefined,
      subject: opts.subject,
      html: opts.html,
    });
    return { sent: true };
  } catch (err: any) {
    console.error("sendCompanyEmailAlert error:", err);
    return { sent: false, reason: err?.message || "SMTP_SEND_FAILED" };
  }
}

function getVietnamDateParts(now = new Date()) {
  const vnStr = now.toLocaleString("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  // format: "2026-12-14, 14:30"
  const [datePart, timePart] = vnStr.split(",").map((s) => s.trim());
  const [hourStr, minStr] = (timePart || "00:00").split(":");
  const hour = Number(hourStr) % 24;
  const minute = Number(minStr);
  return { dateKey: datePart, hour, minute, totalMinutes: hour * 60 + minute };
}

/**
 * Fires daily server schedule push notifications (GMT+7):
 * - 00:45 (15 mins before 01:00 shutdown): warns staff to save work
 * - 09:00 (1 hour after 08:00 startup): confirms server & DB are online and stable
 */
export async function checkAndDispatchServerSchedule(
  forceType?: "pre_shutdown" | "online_ready"
): Promise<{ triggered: string | null; result?: any }> {
  const { dateKey, totalMinutes } = getVietnamDateParts();

  let targetType: "pre_shutdown" | "online_ready" | null = forceType || null;
  if (!targetType) {
    // Window 00:45 -> 00:59 (45..59 mins)
    if (totalMinutes >= 45 && totalMinutes <= 59) {
      targetType = "pre_shutdown";
    }
    // Window 09:00 -> 09:20 (540..560 mins) — 1 hour after 08:00 boot
    else if (totalMinutes >= 540 && totalMinutes <= 560) {
      targetType = "online_ready";
    }
  }

  if (!targetType) return { triggered: null };

  const dedupKey = `server_push_${targetType}_${dateKey}`;
  if (!forceType) {
    const existing = await prisma.systemSetting.findUnique({ where: { key: dedupKey } });
    if (existing) return { triggered: null };
  }

  const payload: PushPayload =
    targetType === "pre_shutdown"
      ? {
          title: "⚠️ Server Maintech sắp tắt sau 15 phút (01:00)",
          body: "Hệ thống Admin ERP & Database sẽ tự động nghỉ bảo trì từ 01:00 đến 08:00 sáng. Vui lòng lưu công việc đang làm.",
          url: "/admin",
          tag: `server-shutdown-${dateKey}`,
        }
      : {
          title: "✅ Server Maintech đã bật & hoạt động ổn định",
          body: "Hệ thống Admin ERP & Database đã khởi động từ 08:00 và sẵn sàng làm việc (08:00 – 01:00).",
          url: "/admin",
          tag: `server-online-${dateKey}`,
        };

  const pushRes = await sendPushNotifications(payload);

  await prisma.systemSetting.upsert({
    where: { key: dedupKey },
    update: { value: JSON.stringify({ at: new Date().toISOString(), ...pushRes }) },
    create: { key: dedupKey, value: JSON.stringify({ at: new Date().toISOString(), ...pushRes }) },
  });

  return { triggered: targetType, result: pushRes };
}

// Lightweight in-process 60s ticker so OPERATION dispatches 00:45 & 09:00 automatically
const globalForScheduler = globalThis as unknown as {
  __maintechScheduleTimerStarted?: boolean;
};

export function ensureServerScheduleTicker() {
  if (globalForScheduler.__maintechScheduleTimerStarted) return;
  globalForScheduler.__maintechScheduleTimerStarted = true;
  if (typeof setInterval === "undefined") return;

  setInterval(() => {
    checkAndDispatchServerSchedule().catch(() => {});
  }, 60 * 1000);
}
