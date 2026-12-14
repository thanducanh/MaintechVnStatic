"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import toast from "react-hot-toast";
import {
  Bell,
  BellRing,
  Wrench,
  FileText,
  Wallet,
  Award,
  Mail,
  CheckCircle2,
  RefreshCw,
  Smartphone,
  Send,
  Loader2,
} from "lucide-react";

interface AlertItem {
  id: string;
  category: "maintenance" | "contract" | "finance" | "certificate" | "document" | "message";
  severity: "danger" | "warning" | "info";
  title: string;
  subtitle: string;
  href: string;
}

const CATEGORY_META = {
  maintenance: { label: "Bảo trì", icon: Wrench },
  contract: { label: "Hợp đồng", icon: FileText },
  finance: { label: "Công nợ", icon: Wallet },
  certificate: { label: "Chứng chỉ", icon: Award },
  document: { label: "Giấy tờ", icon: FileText },
  message: { label: "Tin nhắn", icon: Mail },
};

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

export default function GlobalAlertBell() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AlertItem[]>([]);
  const [urgentCount, setUrgentCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const knownIdsRef = useRef<Set<string> | null>(null);

  // Web Push (Mobile / Desktop native push) state
  const [pushSupported, setPushSupported] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);

  const loadAlerts = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const nextItems: AlertItem[] = data.items || [];
        setItems(nextItems);
        setUrgentCount(data.urgentCount || 0);

        // Real-time detection of brand-new alerts (e.g., new customer message)
        if (knownIdsRef.current !== null) {
          const newlyArrived = nextItems.filter((it) => !knownIdsRef.current!.has(it.id));
          if (newlyArrived.length > 0) {
            const first = newlyArrived[0];
            toast(
              `${first.category === "message" ? "📩" : "🔔"} ${first.title}: ${first.subtitle}`,
              { duration: 7000 }
            );
          }
        }
        knownIdsRef.current = new Set(nextItems.map((it) => it.id));
      }
    } catch {
      // ignore network error silently
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Check current browser/PWA push subscription status
  useEffect(() => {
    if (typeof window === "undefined") return;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setPushSupported(supported);
    if (!supported) return;

    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        setPushEnabled(Boolean(sub));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAlerts();
  }, [pathname]);

  // Real-time 15-second background polling for instant alerts while app is open
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadAlerts(true);
      }
    }, 15000);
    const onFocus = () => loadAlerts(true);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleTogglePush = async () => {
    if (!pushSupported) {
      toast.error("Trình duyệt này chưa hỗ trợ Push. Trên iPhone, hãy bấm Chia sẻ → Thêm vào Màn hình chính trước!");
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
        setPushEnabled(false);
        toast.success("Đã tắt thông báo đẩy trên thiết bị này.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Bạn chưa cấp quyền thông báo! Hãy bật quyền Thông báo trong cài đặt trình duyệt / điện thoại.");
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

      const deviceLabel = navigator.userAgent.slice(0, 100);
      const saveRes = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sub.toJSON(),
          deviceLabel,
        }),
      });
      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error || "Lưu đăng ký thiết bị thất bại");
      }

      setPushEnabled(true);
      toast.success("🔔 Đã bật thông báo đẩy về thiết bị này thành công!");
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
        toast.success(`Đã bắn thông báo thử đến ${data.sent} thiết bị!`);
      } else {
        toast.error("Chưa có thiết bị nào đăng ký. Hãy bấm Bật thông báo trước!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Lỗi gửi thử thông báo");
    } finally {
      setTestBusy(false);
    }
  };

  const totalCount = items.length;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadAlerts();
        }}
        title="Trung tâm thông báo Real-time & Push điện thoại"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
      >
        {pushEnabled ? <BellRing size={17} className="text-[#C8102E]" /> : <Bell size={17} />}
        {totalCount > 0 && (
          <span
            className={`absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white shadow-xs ${
              urgentCount > 0 ? "bg-red-600 animate-pulse" : "bg-amber-500"
            }`}
          >
            {totalCount > 99 ? "99+" : totalCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl z-50">
          <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Thông báo Real-time ({totalCount})
              </h3>
              <p className="text-[11px] text-slate-500">
                Tin nhắn khách hàng, lịch Server &amp; công việc
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadAlerts()}
              title="Làm mới"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? "animate-spin text-[#C8102E]" : ""} />
            </button>
          </div>

          {/* Mobile / Desktop Native Push Control Strip */}
          <div className="border-b border-slate-200 bg-gradient-to-r from-red-50/70 to-slate-50 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    pushEnabled ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-[#C8102E]"
                  }`}
                >
                  <Smartphone size={15} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">
                    {pushEnabled ? "Đã bật Push về thiết bị này" : "Nhận thông báo về điện thoại"}
                  </div>
                  <div className="text-[10px] text-slate-500 leading-tight">
                    Tin mới • Task KPI • Server 00:45 &amp; 09:00
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {pushEnabled && (
                  <button
                    type="button"
                    onClick={handleSendTestPush}
                    disabled={testBusy}
                    title="Gửi thông báo thử ngay"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                  >
                    {testBusy ? <Loader2 size={11} className="animate-spin" /> : <Send size={11} />}
                    Thử
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleTogglePush}
                  disabled={pushBusy}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                    pushEnabled
                      ? "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                      : "bg-[#C8102E] text-white hover:bg-[#a60d26]"
                  }`}
                >
                  {pushBusy && <Loader2 size={11} className="animate-spin" />}
                  {pushEnabled ? "Tắt" : "Bật ngay"}
                </button>
              </div>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center">
                <CheckCircle2 size={26} className="text-emerald-500" />
                <div className="text-sm font-semibold text-slate-800">Mọi hạng mục đều ổn định!</div>
                <p className="text-xs text-slate-400">
                  Không có tin nhắn tồn đọng, hợp đồng hay lịch bảo trì quá hạn.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;
                const badgeClass =
                  item.severity === "danger"
                    ? "bg-red-50 text-red-600 border-red-200"
                    : item.severity === "warning"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-blue-50 text-blue-700 border-blue-200";

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${badgeClass}`}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {meta.label}
                        </span>
                        {item.severity === "danger" && (
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
