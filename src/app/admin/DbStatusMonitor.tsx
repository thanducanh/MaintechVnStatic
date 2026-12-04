// 📍 File: src/app/admin/DbStatusMonitor.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Database,
  Lock,
  AlertTriangle,
  CheckCircle2,
  Power,
  RefreshCw,
  Camera,
  X,
} from "lucide-react";
import type { DbMode } from "@/lib/erp-db-state";

interface DbStatusPayload {
  online: boolean;
  mode: DbMode;
  readOnlyForced: boolean;
  shuttingDown: boolean;
  shutdownMessage: string;
  announcedAt: string | null;
  checkedAt: string;
}

export default function DbStatusMonitor({
  isExecutive,
}: {
  isExecutive: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<DbStatusPayload | null>(null);
  const [showControlModal, setShowControlModal] = useState(false);
  const [customMsg, setCustomMsg] = useState(
    "Máy chủ DB nội bộ chuẩn bị tắt cuối ngày. Vui lòng lưu công việc ngay — sau khi tắt, ERP sẽ chuyển sang chế độ CHỈ XEM (Read-Only)."
  );
  const [busy, setBusy] = useState(false);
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

      // Phát hiện chuyển trạng thái quan trọng -> bật thông báo nổi ngay!
      if (prev && prev !== data.mode) {
        if (data.mode === "LIVE" && (prev === "READ_ONLY" || prev === "SHUTTING_DOWN")) {
          setJustCameOnline(true);
          toast.success(
            "🟢 Cơ sở dữ liệu đã BẬT! Hệ thống đã mở khóa — anh/chị có thể chỉnh sửa và tương tác bình thường.",
            { duration: 8000 }
          );
          router.refresh();
        } else if (data.mode === "SHUTTING_DOWN") {
          toast(
            "⚠️ Thông báo: Máy chủ DB chuẩn bị tắt! Vui lòng lưu công việc đang làm.",
            { duration: 8000, icon: "⚠️" }
          );
        } else if (data.mode === "READ_ONLY") {
          toast.error(
            "🔒 Máy chủ DB đã TẮT — ERP đã tự chuyển sang chế độ CHỈ XEM (không cho phép chỉnh sửa).",
            { duration: 8000 }
          );
        }
      } else if (!prev) {
        // Lần đầu mới vào trang trong phiên -> thông báo nhẹ trạng thái DB
        try {
          const notifiedKey = `maintech_db_greeted_${data.mode}`;
          if (!sessionStorage.getItem(notifiedKey)) {
            sessionStorage.setItem(notifiedKey, "1");
            if (data.mode === "LIVE") {
              toast.success("🟢 DB nội bộ đã BẬT — Có thể chỉnh sửa & tương tác!", {
                duration: 4500,
              });
            } else if (data.mode === "READ_ONLY") {
              toast("🔒 DB đang tắt — Đang xem ở chế độ CHỈ ĐỌC (Read-Only).", {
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
            ? "🟢 DB đang Online — Cho phép chỉnh sửa!"
            : "🔒 DB đang Offline — Chế độ Chỉ xem (Read-Only)"
        );
      }
    } catch {
      // Mạng hoặc server tạm mất kết nối -> chuyển sang READ_ONLY
      const prev = prevModeRef.current;
      prevModeRef.current = "READ_ONLY";
      setStatus({
        online: false,
        mode: "READ_ONLY",
        readOnlyForced: false,
        shuttingDown: false,
        shutdownMessage: "",
        announcedAt: null,
        checkedAt: new Date().toISOString(),
      });
      if (prev && prev !== "READ_ONLY") {
        toast.error("🔒 Mất kết nối máy chủ DB — Chuyển sang chế độ CHỈ XEM!", {
          duration: 7000,
        });
      }
    }
  };

  useEffect(() => {
    pollStatus(true);
    const interval = setInterval(() => pollStatus(true), 12000);
    const onFocus = () => pollStatus(true);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const triggerAction = async (
    action: "PREPARE_SHUTDOWN" | "CANCEL_SHUTDOWN" | "EXPORT_SNAPSHOT"
  ) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/db-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          message: customMsg,
          exportSnapshot: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể thực hiện thao tác!");
        return;
      }
      toast.success(data.message || "Đã cập nhật trạng thái DB!");
      setShowControlModal(false);
      await pollStatus(true);
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setBusy(false);
    }
  };

  const mode: DbMode = status?.mode || "LIVE";

  return (
    <>
      {/* 1. Compact Pill Status Bar (always visible above ERP content) */}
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

          <div className="min-w-0">
            {mode === "LIVE" && (
              <p className="font-semibold">
                <strong className="text-emerald-800">DB nội bộ đang BẬT (Online):</strong>{" "}
                Đã mở khóa toàn quyền thêm, sửa, duyệt &amp; tương tác trực tiếp.
              </p>
            )}
            {mode === "SHUTTING_DOWN" && (
              <p className="font-bold text-amber-900">
                ⚠️ THÔNG BÁO CHUẨN BỊ TẮT DB:{" "}
                <span className="font-medium">
                  {status?.shutdownMessage ||
                    "Vui lòng lưu công việc ngay — sắp chuyển sang chế độ CHỈ XEM (Read-Only)."}
                </span>
              </p>
            )}
            {mode === "READ_ONLY" && (
              <p className="font-bold text-rose-900">
                🔒 CHẾ ĐỘ CHỈ XEM (DB nội bộ đang TẮT):{" "}
                <span className="font-medium">
                  Chỉ được xem dữ liệu tĩnh, tạm khóa chỉnh sửa. Khi sáng bật lại DB, hệ thống sẽ tự thông báo mở khóa!
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => pollStatus(false)}
            title="Kiểm tra lại kết nối DB ngay"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={12} /> Kiểm tra DB
          </button>

          {isExecutive && mode === "LIVE" && (
            <button
              type="button"
              onClick={() => setShowControlModal(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-100/80 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
            >
              <Power size={12} /> Chuẩn bị tắt DB
            </button>
          )}

          {isExecutive && mode === "SHUTTING_DOWN" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => triggerAction("CANCEL_SHUTDOWN")}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 size={12} /> Hủy tắt — Mở lại bình thường
            </button>
          )}
        </div>
      </div>

      {/* 2. Executive Pre-Shutdown & Snapshot Modal */}
      {showControlModal && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => !busy && setShowControlModal(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Database size={17} className="text-amber-400" />
                <h3 className="text-sm font-bold">
                  Thông báo Trước khi Tắt DB &amp; Chụp Bản Tĩnh (Read-Only)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowControlModal(false)}
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-5 text-xs text-slate-700">
              <p className="leading-relaxed">
                Khi bấm <b>&ldquo;Phát cảnh báo &amp; Chụp bản tĩnh&rdquo;</b>:
              </p>
              <ul className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-slate-800">
                <li>1. Toàn bộ người đang mở ERP sẽ thấy <b>cảnh báo vàng</b> nhắc lưu công việc trước khi tắt máy chủ DB.</li>
                <li>2. Hệ thống tự xuất <b>bản chụp tĩnh mới nhất</b> (Khách hàng, Hợp đồng, Tài chính, Giấy tờ, Nhân sự) để xem Read-Only khi tắt PC.</li>
                <li>3. Sáng hôm sau khi anh bật lại PC/DB, ERP sẽ tự hiện thông báo xanh: <b>&ldquo;DB đã bật — Có thể tương tác!&rdquo;</b></li>
              </ul>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Nội dung thông báo gửi nhân sự:
                </label>
                <textarea
                  rows={3}
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => triggerAction("EXPORT_SNAPSHOT")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100"
                >
                  <Camera size={14} /> Chỉ chụp bản tĩnh
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setShowControlModal(false)}
                    className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => triggerAction("PREPARE_SHUTDOWN")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    <Power size={14} /> {busy ? "Đang xử lý..." : "Phát cảnh báo & Chụp bản tĩnh"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
