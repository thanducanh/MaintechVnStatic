"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  RotateCcw,
  Trash2,
  FileSignature,
  Wallet,
  Briefcase,
  Clock,
  Loader2,
} from "lucide-react";

export interface ErpTrashItemDTO {
  id: number;
  entityType: "FINANCE" | "DOCUMENT" | "CRM_CONTRACT";
  title: string;
  summary: string;
  deletedBy: string;
  deletedAt: string;
}

function formatVnDateTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr.slice(0, 10);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return dateStr;
  }
}

function daysLeftBeforePurge(deletedAt: string): number {
  const t = new Date(deletedAt).getTime();
  if (Number.isNaN(t)) return 30;
  const elapsedDays = Math.floor((Date.now() - t) / (24 * 60 * 60 * 1000));
  return Math.max(0, 30 - elapsedDays);
}

const TYPE_META = {
  DOCUMENT: {
    label: "Giấy tờ & HĐ",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: FileSignature,
  },
  FINANCE: {
    label: "Phiếu Thu – Chi",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Wallet,
  },
  CRM_CONTRACT: {
    label: "Hợp đồng CRM",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Briefcase,
  },
};

export default function ErpTrashClient({
  initialItems,
  initialFilter = "ALL",
}: {
  initialItems: ErpTrashItemDTO[];
  initialFilter?: "ALL" | "DOCUMENT" | "FINANCE" | "CRM_CONTRACT";
}) {
  const router = useRouter();
  const [items, setItems] = useState<ErpTrashItemDTO[]>(initialItems);
  const [filter, setFilter] = useState<"ALL" | "DOCUMENT" | "FINANCE" | "CRM_CONTRACT">(initialFilter);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [purgeTarget, setPurgeTarget] = useState<ErpTrashItemDTO | null>(null);

  const counts = useMemo(() => {
    return {
      ALL: items.length,
      DOCUMENT: items.filter((i) => i.entityType === "DOCUMENT").length,
      FINANCE: items.filter((i) => i.entityType === "FINANCE").length,
      CRM_CONTRACT: items.filter((i) => i.entityType === "CRM_CONTRACT").length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === "ALL") return items;
    return items.filter((i) => i.entityType === filter);
  }, [items, filter]);

  const handleAction = async (item: ErpTrashItemDTO, action: "restore" | "purge") => {
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/trash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể thực hiện thao tác!");
        return;
      }
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      toast.success(
        action === "restore"
          ? `Đã khôi phục "${item.title}" về mục gốc!`
          : `Đã xóa vĩnh viễn "${item.title}"!`
      );
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
      <div className="border-b px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5 bg-white">
        <h2 className="text-sm sm:text-base font-bold text-slate-900">
          Hợp đồng, Giấy tờ &amp; Phiếu Thu – Chi đã xóa ({items.length})
        </h2>
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          {(
            [
              { key: "ALL", label: `Tất cả (${counts.ALL})` },
              { key: "DOCUMENT", label: `📄 Giấy tờ & HĐ (${counts.DOCUMENT})` },
              { key: "FINANCE", label: `💰 Thu – Chi (${counts.FINANCE})` },
              { key: "CRM_CONTRACT", label: `🤝 HĐ CRM (${counts.CRM_CONTRACT})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                filter === t.key ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-400">
          Không có hợp đồng, giấy tờ hay phiếu thu chi nào trong thùng rác.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((item) => {
            const meta = TYPE_META[item.entityType] || TYPE_META.DOCUMENT;
            const Icon = meta.icon;
            const daysLeft = daysLeftBeforePurge(item.deletedAt);
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                      <Icon size={11} /> {meta.label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                      <Clock size={10} /> Còn {daysLeft} ngày tự xóa
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 leading-snug">{item.title}</div>
                  {item.summary && <div className="text-xs text-slate-600">{item.summary}</div>}
                  <div className="text-[11px] text-slate-400">
                    Xóa bởi <strong className="text-slate-600">@{item.deletedBy}</strong> • {formatVnDateTime(item.deletedAt)}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(item, "restore")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isBusy ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                    Khôi phục
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setPurgeTarget(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60"
                  >
                    <Trash2 size={13} /> Xóa vĩnh viễn
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom In-App Purge Confirmation Modal */}
      {purgeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200/80">
            <div className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Trash2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900">Xóa vĩnh viễn khỏi Thùng rác?</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Mục <strong>{purgeTarget.title}</strong> sẽ bị xóa vĩnh viễn và không thể khôi phục lại nữa.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setPurgeTarget(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = purgeTarget;
                  setPurgeTarget(null);
                  await handleAction(target, "purge");
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Xóa vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
