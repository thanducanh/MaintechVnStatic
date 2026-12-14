"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import toast from "react-hot-toast";
import {
  Bell,
  Wrench,
  FileText,
  Wallet,
  Award,
  Mail,
  CheckCircle2,
  RefreshCw,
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

export default function GlobalAlertBell() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AlertItem[]>([]);
  const [urgentCount, setUrgentCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const knownIdsRef = useRef<Set<string> | null>(null);

  const loadAlerts = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/alerts", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const nextItems: AlertItem[] = data.items || [];
        setItems(nextItems);
        setUrgentCount(data.urgentCount || 0);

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

  useEffect(() => {
    loadAlerts();
  }, [pathname]);

  // Real-time 15-second background polling while app is visible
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
        title="Trung tâm nhắc việc & cảnh báo"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
      >
        <Bell size={17} />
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
                Nhắc việc &amp; Cảnh báo ({totalCount})
              </h3>
              <p className="text-[11px] text-slate-500">
                Tin nhắn khách hàng, hợp đồng, lịch bảo trì &amp; công nợ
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

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <CheckCircle2 size={28} className="text-emerald-500" />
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
