// 📍 File: src/app/admin/DbStatusMonitor.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Lock, AlertTriangle, RefreshCw, Clock } from "lucide-react";
import type { DbMode } from "@/lib/erp-db-state";

interface DbStatusPayload {
  online: boolean;
  mode: DbMode;
  readOnlyForced: boolean;
  minutesUntilShutdown: number | null;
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
  const [justCameOnline, setJustCameOnline] = useState(false);
  const prevModeRef = useRef<DbMode | null>(null);

  const pollStatus = async (silent = true) => {
    try {
      const res = await fetch("/api/admin/db-status", { cache: "no-store" });
      if (!res.ok) return;
      const data: DbStatusPayload = await res.json();
      setStatus(data);

      const prev = prevModeRef.current;
      prevModeRef.current = data.mode;

      // Tự động bắn thông báo nổi ngay khi đổi trạng thái (00:30 cảnh báo tắt / 01:00 tắt / 08:00 bật lại)
      if (prev && prev !== data.mode) {
        if (data.mode === "LIVE" && (prev === "READ_ONLY" || prev === "SHUTTING_DOWN")) {
          setJustCameOnline(true);
          toast.success(
            "🟢 Cơ sở dữ liệu đã BẬT! Hệ thống đã mở khóa — anh/chị có thể thêm, sửa, duyệt & tương tác bình thường.",
            { duration: 8000 }
          );
          router.refresh();
        } else if (data.mode === "SHUTTING_DOWN") {
          toast(
            `⚠️ Sắp đến 01:00 sáng — DB sẽ tự tắt sau ${data.minutesUntilShutdown ?? 30} phút! Vui lòng lưu công việc đang làm.`,
            { duration: 8000, icon: "⚠️" }
          );
        } else if (data.mode === "READ_ONLY") {
          toast.error(
            "🔒 Máy chủ DB đã TẮT (01:00 – 08:00 sáng) — ERP chuyển sang chế độ CHỈ XEM.",
            { duration: 8000 }
          );
        }
      } else if (!prev) {
        // Thông báo 1 lần mỗi phiên đăng nhập khi mới vào ERP
        try {
          const greetedKey = `maintech_db_schedule_greet_${data.mode}`;
          if (!sessionStorage.getItem(greetedKey)) {
            sessionStorage.setItem(greetedKey, "1");
            if (data.mode === "LIVE") {
              toast.success("🟢 DB đã BẬT (08:00 – 01:00) — Đã sẵn sàng tương tác!", {
                duration: 4500,
              });
            } else if (data.mode === "SHUTTING_DOWN") {
              toast(`⚠️ DB sắp tự tắt lúc 01:00 sáng! Vui lòng lưu công việc.`, {
                duration: 7000,
                icon: "⚠️",
              });
            } else {
              toast("🔒 DB đang tắt theo lịch (01:00 – 08:00) — Chế độ CHỈ XEM.", {
                duration: 6000,
                icon: "🔒",
              });
            }
          }
        } catch {}
      }

      if (!silent) {
        toast.success(
          data.online
            ? "🟢 DB đang BẬT — Có thể chỉnh sửa & tương tác!"
            : "🔒 DB đang TẮT — Chế độ CHỈ XEM (bật lại 08:00 sáng)"
        );
      }
    } catch {
      const prev = prevModeRef.current;
      prevModeRef.current = "READ_ONLY";
      setStatus({
        online: false,
        mode: "READ_ONLY",
        readOnlyForced: false,
        minutesUntilShutdown: null,
        scheduleLabel: "08:00 – 01:00 (GMT+7)",
        message:
          "Máy chủ DB đang TẮT (lịch nghỉ 01:00 – 08:00 sáng). Hệ thống đang ở chế độ CHỈ XEM, sẽ tự mở khóa lúc 08:00 sáng!",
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
    pollStatus(true);
    const interval = setInterval(() => pollStatus(true), 15000);
    const onFocus = () => pollStatus(true);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const mode: DbMode = status?.mode || "LIVE";

  return (
    <div
      className={`mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-2xs transition-colors ${
        mode === "LIVE"
          ? justCameOnline
            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
            : "border-emerald-200/80 bg-emerald-50/50 text-emerald-900"
          : mode === "SHUTTING_DOWN"
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-rose-300 bg-rose-50 text-rose-950"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {mode === "LIVE" ? (
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
        ) : mode === "SHUTTING_DOWN" ? (
          <AlertTriangle size={16} className="shrink-0 text-amber-600 animate-pulse" />
        ) : (
          <Lock size={15} className="shrink-0 text-rose-600" />
        )}

        <p className="font-medium leading-snug">
          {status?.message ||
            "DB nội bộ đã BẬT (hoạt động 08:00 – 01:00 sáng) — Đã mở khóa toàn quyền thêm, sửa, duyệt & tương tác."}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-1 text-[10px] font-bold text-slate-600 border border-slate-200/70">
          <Clock size={11} /> Bật 08:00 • Tắt 01:00
        </span>
        <button
          type="button"
          onClick={() => pollStatus(false)}
          title="Kiểm tra trạng thái DB ngay"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={12} /> Kiểm tra DB
        </button>
      </div>
    </div>
  );
}
