"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { KeyRound, X, Settings, LogOut, Info, Database, Server, Users, MessageSquare, HardDrive, Link as LinkIcon, Github, Smartphone, Send, Loader2, ArrowUpCircle, RefreshCw } from "lucide-react";
import { changePassword, logout } from "@/actions/auth";
import { getSystemInfo } from "@/actions/system";
import toast from "react-hot-toast";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function SettingsDropdown({ isManager = false }: { isManager?: boolean }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isSystemModalOpen, setIsSystemModalOpen] = useState(false);
  const [systemData, setSystemData] = useState<any>(null);

  // Mobile Push Notification controls (inside Settings)
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);

  // Manual System Update check
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<{
    supported?: boolean;
    hasUpdate?: boolean;
    behindCount?: number;
    localCommit?: string;
    remoteCommit?: string;
    latestMessage?: string;
  } | null>(null);
  
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const syncPushState = async () => {
    if (typeof window === "undefined") return;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setPushSupported(supported);
    if (!supported) return;

    try {
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        reg = await navigator.serviceWorker.register("/sw.js");
      }
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const readyReg = await navigator.serviceWorker.ready;
        sub = await readyReg.pushManager.getSubscription();
      }

      if (sub) {
        setPushEnabled(true);
        try { localStorage.setItem("maintech_push_enabled", "1"); } catch {}
        return;
      }

      // Auto-heal: if user had enabled push before & OS permission is still granted, silently re-subscribe
      let wantedOn = false;
      try { wantedOn = localStorage.getItem("maintech_push_enabled") === "1"; } catch {}
      if (wantedOn && Notification.permission === "granted") {
        const keyRes = await fetch("/api/admin/push/subscribe", { cache: "no-store" });
        const keyData = await keyRes.json().catch(() => ({}));
        if (keyRes.ok && keyData.publicKey) {
          const readyReg = await navigator.serviceWorker.ready;
          const newSub = await readyReg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
          });
          await fetch("/api/admin/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...newSub.toJSON(),
              deviceLabel: navigator.userAgent.slice(0, 100),
            }),
          });
          setPushEnabled(true);
          return;
        }
      }

      setPushEnabled(false);
    } catch {
      // ignore transient SW startup errors
    }
  };

  useEffect(() => {
    setMounted(true);
    syncPushState();
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isDropdownOpen) {
      syncPushState();
    }
  }, [isDropdownOpen]);

  const handleTogglePush = async () => {
    if (!pushSupported) {
      toast.error("Trình duyệt này chưa hỗ trợ Push. Trên iPhone, hãy Thêm vào Màn hình chính trước!");
      return;
    }
    setPushBusy(true);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      if (pushEnabled) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/admin/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
        try { localStorage.removeItem("maintech_push_enabled"); } catch {}
        setPushEnabled(false);
        toast.success("Đã tắt thông báo đẩy trên thiết bị này.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Bạn chưa cấp quyền thông báo! Hãy bật quyền Thông báo trong cài đặt điện thoại.");
        return;
      }

      const keyRes = await fetch("/api/admin/push/subscribe", { cache: "no-store" });
      const keyData = await keyRes.json();
      if (!keyRes.ok || !keyData.publicKey) {
        throw new Error(keyData.error || "Không lấy được khóa VAPID");
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
      });

      const saveRes = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sub.toJSON(),
          deviceLabel: navigator.userAgent.slice(0, 100),
        }),
      });
      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error || "Lưu đăng ký thiết bị thất bại");
      }

      try { localStorage.setItem("maintech_push_enabled", "1"); } catch {}
      setPushEnabled(true);
      toast.success("Đã bật thông báo đẩy về thiết bị này!");
    } catch (err: any) {
      toast.error(err?.message || "Không thể bật thông báo đẩy");
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendTestPush = async () => {
    setTestBusy(true);
    try {
      const res = await fetch("/api/admin/push/test", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gửi thử thất bại");
      if (data.sent > 0) {
        toast.success(`Đã gửi thông báo thử đến ${data.sent} thiết bị!`);
      } else {
        toast.error("Chưa có thiết bị nào đăng ký. Hãy bấm Bật trước!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Lỗi gửi thử thông báo");
    } finally {
      setTestBusy(false);
    }
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    try {
      const res = await fetch("/api/admin/system/update?fresh=1", { cache: "no-store" });
      const data = await res.json();
      setUpdateInfo(data);
      if (!data.supported) {
        toast("Môi trường này tự động đồng bộ qua Vercel/GitHub.");
      } else if (data.hasUpdate) {
        toast.success(`Có bản cập nhật mới (${data.behindCount} thay đổi)! Bấm "Cập nhật ngay" để nâng cấp.`);
      } else {
        toast.success(`Hệ thống đang ở phiên bản mới nhất (${data.localCommit || "latest"})!`);
      }
    } catch {
      toast.error("Không thể kiểm tra cập nhật lúc này.");
    } finally {
      setCheckingUpdate(false);
    }
  };

  const triggerSystemUpdate = () => {
    setIsDropdownOpen(false);
    window.dispatchEvent(new CustomEvent("maintech:start-system-update"));
  };

  async function handlePasswordSubmit(formData: FormData) {
    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }

    setLoading(true);
    const res = await changePassword(formData);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Cập nhật tài khoản thành công!");
      setIsPasswordModalOpen(false);
    }
  }

  const openPasswordModal = () => {
    setIsDropdownOpen(false);
    setIsPasswordModalOpen(true);
  };

  const openSystemModal = async () => {
    setIsDropdownOpen(false);
    setIsSystemModalOpen(true);
    const res = await getSystemInfo();
    if (res.success) {
      setSystemData(res.data);
    } else {
      toast.error("Không thể lấy thông tin hệ thống");
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center justify-center p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer text-slate-600"
        title="Cài đặt"
      >
        <Settings size={20} />
      </button>

      {isDropdownOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 py-1.5">
          {/* Mobile Push Notification Controls */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/70">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone
                  size={15}
                  className={pushEnabled ? "text-emerald-600 shrink-0" : "text-slate-500 shrink-0"}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">
                    Thông báo điện thoại
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {pushEnabled ? "Đang bật trên máy này" : "Chưa bật trên máy này"}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {pushEnabled && (
                  <button
                    type="button"
                    onClick={handleSendTestPush}
                    disabled={testBusy}
                    title="Gửi thông báo thử nghiệm"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                  >
                    {testBusy ? <Loader2 size={11} className="animate-spin" /> : <Send size={11} />}
                    Thử
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleTogglePush}
                  disabled={pushBusy}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                    pushEnabled
                      ? "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                      : "bg-[#C8102E] text-white hover:bg-[#a60d26]"
                  }`}
                >
                  {pushBusy && <Loader2 size={11} className="animate-spin" />}
                  {pushEnabled ? "Tắt" : "Bật"}
                </button>
              </div>
            </div>
          </div>

          {/* Manual System Update Controls (Manager / Admin) */}
          {isManager && (
            <div className="px-3.5 py-2 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleCheckUpdate}
                  disabled={checkingUpdate}
                  className="flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-indigo-700 cursor-pointer disabled:opacity-50"
                >
                  {checkingUpdate ? (
                    <Loader2 size={14} className="animate-spin text-indigo-600" />
                  ) : (
                    <RefreshCw size={14} className="text-indigo-600" />
                  )}
                  Kiểm tra cập nhật
                </button>
                {updateInfo?.hasUpdate && (
                  <button
                    type="button"
                    onClick={triggerSystemUpdate}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <ArrowUpCircle size={12} />
                    Cập nhật ({updateInfo.behindCount})
                  </button>
                )}
              </div>
              {updateInfo?.supported && (
                <div className="mt-1 text-[10px] text-slate-400 truncate">
                  {updateInfo.hasUpdate
                    ? `Mới: ${updateInfo.latestMessage || updateInfo.remoteCommit}`
                    : `Đang ở bản mới nhất (${updateInfo.localCommit})`}
                </div>
              )}
            </div>
          )}

          <button 
            onClick={openSystemModal}
            className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
          >
            <Info size={16} className="text-blue-500" />
            Thông tin hệ thống
          </button>
          
          <button 
            onClick={openPasswordModal}
            className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
          >
            <KeyRound size={16} className="text-amber-500" />
            Cập nhật tài khoản
          </button>
          
          <div className="h-px bg-slate-100 my-1"></div>
          <form action={logout}>
            <button 
              type="submit"
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-slate-50 flex items-center gap-2 font-medium cursor-pointer"
            >
              <LogOut size={16} />
              Đăng xuất
            </button>
          </form>
        </div>
      )}

      {/* Password Modal */}
      {mounted && isPasswordModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setIsPasswordModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-slate-800">Cập nhật tài khoản</h3>
              <button onClick={() => setIsPasswordModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form action={handlePasswordSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tên đăng nhập mới (Username)</label>
                  <input 
                    type="text" 
                    name="newUsername"
                    required
                    placeholder="vd: admin"
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu cũ (để xác nhận)</label>
                  <input 
                    type="password" 
                    name="oldPassword"
                    required
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu mới</label>
                  <input 
                    type="password" 
                    name="newPassword"
                    required
                    minLength={6}
                    placeholder="Ít nhất 6 ký tự"
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
                  <input 
                    type="password" 
                    name="confirmPassword"
                    required
                    minLength={6}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div className="mt-6 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsPasswordModalOpen(false)} 
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors text-sm"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm disabled:opacity-50"
                >
                  {loading ? "Đang xử lý..." : "Cập nhật tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* System Info Modal */}
      {mounted && isSystemModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setIsSystemModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Server size={20} className="text-indigo-600" />
                Thông tin hệ thống
              </h3>
              <button onClick={() => setIsSystemModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 bg-slate-50 max-h-[75vh] overflow-y-auto">
              {!systemData ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Môi trường & cấu hình */}
                  <div className="bg-white p-4 rounded-lg border shadow-sm">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
                      <Server size={16} /> Môi trường & cấu hình
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Máy chủ (Hosting):</span>
                        <span className="font-medium text-slate-900">{systemData.vercelStatus === "Local" ? "Local" : "Vercel (Production)"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Môi trường:</span>
                        <span className="font-medium text-slate-900 capitalize">{systemData.environment}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Next.js Version:</span>
                        <span className="font-medium text-slate-900">{systemData.nextVersion}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Node.js Version:</span>
                        <span className="font-medium text-slate-900">{systemData.nodeVersion}</span>
                      </div>
                    </div>
                  </div>

                  {/* Cơ sở dữ liệu */}
                  <div className="bg-white p-4 rounded-lg border shadow-sm">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
                      <Database size={16} /> Cơ sở dữ liệu
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Loại DB:</span>
                        <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{systemData.database}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Trạng thái (Supabase):</span>
                        <span className={`font-medium ${systemData.dbConnected ? "text-emerald-600" : "text-red-600"}`}>
                          {systemData.dbConnected ? "Đang kết nối" : "Mất kết nối"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 mt-2">
                        <div className="bg-slate-50 rounded p-3 border flex flex-col items-center justify-center">
                          <MessageSquare size={20} className="text-amber-500 mb-1" />
                          <span className="text-2xl font-bold text-slate-800">{systemData.stats.contacts}</span>
                          <span className="text-xs text-slate-500">Tin nhắn</span>
                        </div>
                        <div className="bg-slate-50 rounded p-3 border flex flex-col items-center justify-center">
                          <Users size={20} className="text-indigo-500 mb-1" />
                          <span className="text-2xl font-bold text-slate-800">{systemData.stats.admins}</span>
                          <span className="text-xs text-slate-500">Tài khoản</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dung lượng database */}
                  <div className="bg-white p-4 rounded-lg border shadow-sm">
                    <h4 className="text-sm font-semibold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
                      <HardDrive size={16} /> Dung lượng database
                    </h4>
                    {systemData.sizeError ? (
                       <div className="text-sm text-red-500 flex justify-between">
                         <span className="text-slate-600">Trạng thái:</span>
                         <span className="font-medium">Không thể kiểm tra</span>
                       </div>
                    ) : (
                      <div className="space-y-2 mt-3">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-slate-600">Đã dùng:</span>
                          <span className="font-medium text-slate-900">
                            {(systemData.dbSizeMb || 0).toFixed(2)} MB / {systemData.dbLimitMb || 500} MB
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border">
                          <div 
                            className={`h-2.5 rounded-full transition-all duration-500 ${
                              (systemData.dbPercent || 0) >= 90 ? "bg-red-500" : (systemData.dbPercent || 0) >= 70 ? "bg-amber-400" : "bg-emerald-500"
                            }`} 
                            style={{ width: `${Math.min(systemData.dbPercent || 0, 100)}%` }}
                          ></div>
                        </div>
                        <div className="text-right text-xs text-slate-500 font-medium">
                          {(systemData.dbPercent || 0).toFixed(1)}%
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
            
            <div className="px-6 py-4 border-t bg-white flex justify-end">
              <button 
                onClick={() => setIsSystemModalOpen(false)} 
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
