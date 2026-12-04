// 📍 File: src/app/admin/DbStatusMonitor.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Lock, AlertTriangle, CheckCircle2, RefreshCw, X } from "lucide-react";
import type { DbMode } from "@/lib/erp-db-state";

interface DbStatusPayload {
  online: boolean;
  mode: DbMode;
  readOnlyForced: boolean;
  minutesUntilShutdown: number | null;
  justOpenedWindow?: boolean;
  scheduleLabel: string;
  message: string;
  checkedAt: string;
}

export default function DbStatusMonitor({
  isExecutive: _isExecutive,
}: {
  isExecutive?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<DbStatusPayload | null>(null);
  const [showOnlineNotice, setShowOnlineNotice] = useState(false);
  const prevModeRef = useRef<DbMode | null>(null);

  const pollStatus = async () => {
    try {
      const res = await fetch("/api/admin/db-status", { cache: "no-store" });
      if (!res.ok) return;
      const data: DbStatusPayload = await res.json();
      setStatus(data);

      const prev = prevModeRef.current;
      prevModeRef.current = data.mode;

      // 1. Khi DB vừa chuyển trạng thái trực tiếp trong lúc đang mở trang
      if (prev && prev !== data.mode) {
        if (data.mode === "LIVE" && (prev === "READ_ONLY" || prev === "SHUTTING_DOWN")) {
          setShowOnlineNotice(true);
          toast.success(
            "🟢 Cơ sở dữ liệu đã BẬT! Hệ thống đã mở khóa — anh/chị có thể tương tác & chỉnh sửa bình thường.",
            { duration: 8000 }
          );
          router.refresh();
        } else if (data.mode === "SHUTTING_DOWN") {
          toast(
            `⚠️ Còn ${data.minutesUntilShutdown ?? 15} phút đến 01:00 sáng — DB sắp tự tắt! Vui lòng lưu công việc.`,
            { duration: 8000, icon: "⚠️" }
          );
        } else if (data.mode === "READ_ONLY") {
          setShowOnlineNotice(false);
          toast.error(
            "🔒 Máy chủ DB đã TẮT (01:00 – 08:00 sáng) — ERP chuyển sang chế độ CHỈ XEM.",
            { duration: 8000 }
          );
        }
      } else if (!prev) {
        // 2. Khi mới vào ERP: chỉ hiện thông báo nếu đang ở khung 00:45-01:00, đang OFF, hoặc vừa bật 08:00-08:15
        if (data.mode === "LIVE" && data.justOpenedWindow) {
          try {
            const key = "maintech_db_opened_notified_" + new Date().toISOString().slice(0, 10);
            if (!sessionStorage.getItem(key)) {
              sessionStorage.setItem(key, "1");
              setShowOnlineNotice(true);
              toast.success("🟢 Cơ sở dữ liệu đã BẬT lúc 08:00 — Có thể tương tác & chỉnh sửa!", {
                duration: 6000,
              });
            }
          } catch {
            setShowOnlineNotice(true);
          }
        } else if (data.mode === "SHUTTING_DOWN") {
          toast(`⚠️ DB sắp tự tắt lúc 01:00 sáng (còn ${data.minutesUntilShutdown ?? 15} phút)! Vui lòng lưu công việc.`, {
            duration: 7000,
            icon: "⚠️",
          });
        }
      }
    } catch {
      const prev = prevModeRef.current;
      prevModeRef.current = "READ_ONLY";
      setShowOnlineNotice(false);
      setStatus({
        online: false,
        mode: "READ_ONLY",
        readOnlyForced: false,
        minutesUntilShutdown: null,
        justOpenedWindow: false,
        scheduleLabel: "08:00 – 01:00 (GMT+7)",
        message:
          "Máy chủ DB đang TẮT (lịch nghỉ 01:00 – 08:00 sáng). Hiện chỉ được XEM dữ liệu, tự động mở khóa lúc 08:00 sáng!",
        checkedAt: new Date().toISOString(),
      });
      if (prev && prev !== "READ_ONLY") {
        toast.error("🔒 Máy chủ DB đã TẮT — Chuyển sang chế độ CHỈ XEM!", {
          duration: 7000,
        });
      }
    }
  };

  useEffect(() => {
    pollStatus();
    const interval = setInterval(() => pollStatus(), 15000);
    const onFocus = () => pollStatus();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (!status) return null;

  // Bình thường trong ngày (DB Online, không phải khung vừa bật lại) -> ẨN HOÀN TOÀN cho thoáng giao diện!
  if (status.mode === "LIVE" && !showOnlineNotice) {
    return null;
  }

  return (
    <div
      className={`mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-2xs ${
        status.mode === "LIVE"
          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
          : status.mode === "SHUTTING_DOWN"
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-rose-300 bg-rose-50 text-rose-950"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {status.mode === "LIVE" ? (
          <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
        ) : status.mode === "SHUTTING_DOWN" ? (
          <AlertTriangle size={16} className="shrink-0 text-amber-600 animate-pulse" />
        ) : (
          <Lock size={15} className="shrink-0 text-rose-600" />
        )}

        <p className="font-semibold leading-snug">{status.message}</p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {status.mode === "READ_ONLY" && (
          <button
            type="button"
            onClick={() => pollStatus()}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw size={12} /> Kiểm tra lại
          </button>
        )}
        {status.mode === "LIVE" && showOnlineNotice && (
          <button
            type="button"
            onClick={() => setShowOnlineNotice(false)}
            aria-label="Đóng thông báo"
            className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
