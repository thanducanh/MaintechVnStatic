"use client";

import { useEffect, useState, useRef } from "react";
import { RefreshCw, ArrowUpCircle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";

export interface UpdateStatusPayload {
  supported: boolean;
  isUpdating: boolean;
  stage: string;
  localCommit?: string;
  remoteCommit?: string;
  targetCommit?: string;
  behindCount: number;
  hasUpdate: boolean;
  latestMessage?: string;
  latestDate?: string;
}

export default function SystemUpdateOverlay({ isManager }: { isManager: boolean }) {
  const [status, setStatus] = useState<UpdateStatusPayload | null>(null);
  const [updatingOverlay, setUpdatingOverlay] = useState(false);
  const [overlayStage, setOverlayStage] = useState("Đang chuẩn bị cập nhật...");
  const [updateDone, setUpdateDone] = useState(false);
  const [dismissedCommit, setDismissedCommit] = useState<string | null>(null);
  const targetCommitRef = useRef<string>("");
  const sawOfflineDuringRestartRef = useRef(false);

  const checkUpdate = async () => {
    try {
      const res = await fetch("/api/admin/system/update", { cache: "no-store" });
      if (!res.ok) return;
      const data: UpdateStatusPayload = await res.json();
      setStatus(data);

      if (data.isUpdating) {
        setUpdatingOverlay(true);
        setOverlayStage(data.stage || "Đang cập nhật hệ thống...");
        if (data.targetCommit) targetCommitRef.current = data.targetCommit;
      }
    } catch {
      // ignore passive check errors
    }
  };

  // Passive check on mount & every 2 minutes
  useEffect(() => {
    checkUpdate();
    const timer = setInterval(checkUpdate, 120 * 1000);
    return () => clearInterval(timer);
  }, []);

  // Listen for manual trigger from SettingsDropdown
  useEffect(() => {
    const handler = () => {
      startSystemUpdate();
    };
    window.addEventListener("maintech:start-system-update", handler);
    return () => window.removeEventListener("maintech:start-system-update", handler);
  }, [status]);

  // Active polling loop while Full-Screen Updating Lock Overlay is shown
  useEffect(() => {
    if (!updatingOverlay) return;

    const poll = setInterval(async () => {
      try {
        const res = await fetch("/api/admin/system/update", { cache: "no-store" });
        if (!res.ok) {
          sawOfflineDuringRestartRef.current = true;
          setOverlayStage("Bước 4/4: Máy chủ đang khởi động lại dịch vụ MaintechERP...");
          return;
        }
        const data: UpdateStatusPayload = await res.json();
        if (data.isUpdating) {
          setOverlayStage(data.stage || "Đang cập nhật hệ thống...");
          return;
        }

        // Finished! Either commit matched or server came back up after restart
        const target = targetCommitRef.current;
        if (
          sawOfflineDuringRestartRef.current ||
          !target ||
          data.localCommit === target ||
          !data.hasUpdate
        ) {
          setUpdateDone(true);
          setOverlayStage("Cập nhật thành công! Đang tải lại giao diện mới...");
          clearInterval(poll);
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        }
      } catch {
        sawOfflineDuringRestartRef.current = true;
        setOverlayStage("Bước 4/4: Máy chủ đang khởi động lại dịch vụ MaintechERP...");
      }
    }, 3000);

    return () => clearInterval(poll);
  }, [updatingOverlay]);

  const startSystemUpdate = async () => {
    if (!isManager) {
      toast.error("Chỉ Quản trị viên / Giám đốc mới có quyền cập nhật hệ thống!");
      return;
    }
    sawOfflineDuringRestartRef.current = false;
    setUpdateDone(false);
    setUpdatingOverlay(true);
    setOverlayStage("Bước 1/4: Đang khởi chạy quy trình cập nhật từ GitHub...");

    try {
      const res = await fetch("/api/admin/system/update", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setUpdatingOverlay(false);
        toast.error(data.error || "Không thể bắt đầu cập nhật");
        return;
      }
      if (data.targetCommit) targetCommitRef.current = data.targetCommit;
      setOverlayStage(data.stage || "Bước 1/4: Đang kéo mã nguồn mới từ GitHub...");
    } catch (err: any) {
      setUpdatingOverlay(false);
      toast.error(err?.message || "Lỗi kết nối máy chủ cập nhật");
    }
  };

  return (
    <>
      {/* Subtle Top Notification Banner when a new version is available on GitHub */}
      {isManager &&
        status?.hasUpdate &&
        !updatingOverlay &&
        dismissedCommit !== status.remoteCommit && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-blue-50 to-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                <ArrowUpCircle size={19} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-900">
                  Có bản cập nhật mới ({status.behindCount} thay đổi) • {status.localCommit} →{" "}
                  {status.remoteCommit}
                </div>
                <p className="text-xs text-slate-600 truncate">
                  {status.latestMessage || "Phiên bản nâng cấp mới đã sẵn sàng trên GitHub."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDismissedCommit(status.remoteCommit || "dismissed")}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={startSystemUpdate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
              >
                <RefreshCw size={13} />
                Cập nhật ngay
              </button>
            </div>
          </div>
        )}

      {/* Full-Screen Lock Overlay while Updating (prevents any clicks/edits/errors mid-update) */}
      {updatingOverlay && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-6">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-7 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
              {updateDone ? (
                <CheckCircle2 size={36} className="text-emerald-400" />
              ) : (
                <Loader2 size={36} className="animate-spin text-indigo-400" />
              )}
            </div>

            <h2 className="text-lg font-extrabold text-white">
              {updateDone ? "Cập nhật hệ thống thành công!" : "Hệ thống đang cập nhật phiên bản mới"}
            </h2>
            <p className="mt-2 text-sm font-medium text-indigo-300">{overlayStage}</p>

            {!updateDone && (
              <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-left text-xs text-amber-200 flex items-start gap-2">
                <ShieldAlert size={15} className="shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Vui lòng <strong>không đóng trình duyệt hay thao tác dữ liệu</strong> trong khoảng
                  30–60 giây. Trang sẽ tự động mở lại ngay khi hệ thống cập nhật xong.
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
