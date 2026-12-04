"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Plus,
  Trash2,
  X,
  Save,
  Loader2,
  Sparkles,
  CheckCircle2,
  Briefcase,
  PiggyBank,
} from "lucide-react";

export interface BudgetCostItem {
  id: string;
  category: string;
  name: string;
  estimatedVnd: number;
  actualVnd: number;
  note?: string;
}

export interface ProfitSplitConfig {
  salaryOpsPct: number;
  bonusPct: number;
  reservePct: number;
  companyProfitPct: number;
}

export interface ContractBudgetDTO {
  id: number;
  contractCode: string | null;
  title: string;
  serviceType: string;
  valueVnd: number;
  status: string;
  budgetItemsJson: string | null;
  profitSplitJson: string | null;
  customer: { companyName: string };
}

const COST_CATEGORIES = [
  "Đặt linh kiện / Phụ tùng",
  "Vận chuyển / Hải quan",
  "Nhân công / Công tác phí",
  "Thuê cẩu / Thiết bị hỗ trợ",
  "Chi phí phát sinh thi công",
  "Thuế / Hoa hồng / Khác",
];

const DEFAULT_SPLIT: ProfitSplitConfig = {
  salaryOpsPct: 40,
  bonusPct: 20,
  reservePct: 20,
  companyProfitPct: 20,
};

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

function parseBudgetItems(json: string | null): BudgetCostItem[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function parseProfitSplit(json: string | null): ProfitSplitConfig {
  if (!json) return { ...DEFAULT_SPLIT };
  try {
    const obj = JSON.parse(json);
    if (obj && typeof obj === "object") {
      return {
        salaryOpsPct: Number(obj.salaryOpsPct) ?? 40,
        bonusPct: Number(obj.bonusPct) ?? 20,
        reservePct: Number(obj.reservePct) ?? 20,
        companyProfitPct: Number(obj.companyProfitPct) ?? 20,
      };
    }
  } catch {}
  return { ...DEFAULT_SPLIT };
}

function calcContractMetrics(c: ContractBudgetDTO) {
  const items = parseBudgetItems(c.budgetItemsJson);
  const estimatedTotal = items.reduce((s, it) => s + (Number(it.estimatedVnd) || 0), 0);
  const actualTotal = items.reduce((s, it) => s + (Number(it.actualVnd) || 0), 0);
  const effectiveCost = items.reduce(
    (s, it) => s + ((Number(it.actualVnd) || 0) > 0 ? Number(it.actualVnd) : Number(it.estimatedVnd) || 0),
    0
  );
  const netSurplus = (Number(c.valueVnd) || 0) - effectiveCost;
  const marginPct = c.valueVnd > 0 ? (netSurplus / c.valueVnd) * 100 : 0;
  return { items, estimatedTotal, actualTotal, effectiveCost, netSurplus, marginPct };
}

export default function ContractBudgetTab({
  initialContracts,
  search,
}: {
  initialContracts: ContractBudgetDTO[];
  search: string;
}) {
  const [contracts, setContracts] = useState<ContractBudgetDTO[]>(initialContracts);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editValueVnd, setEditValueVnd] = useState<string>("0");
  const [editItems, setEditItems] = useState<BudgetCostItem[]>([]);
  const [editSplit, setEditSplit] = useState<ProfitSplitConfig>({ ...DEFAULT_SPLIT });
  const [saving, setSaving] = useState(false);

  const selectedContract = useMemo(
    () => contracts.find((c) => c.id === selectedId) || null,
    [contracts, selectedId]
  );

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contracts;
    return contracts.filter(
      (c) =>
        (c.contractCode || "").toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.customer.companyName.toLowerCase().includes(q)
    );
  }, [contracts, search]);

  const summary = useMemo(() => {
    let totalValue = 0;
    let totalCost = 0;
    let profitCount = 0;
    let lossCount = 0;
    for (const c of contracts) {
      const m = calcContractMetrics(c);
      totalValue += Number(c.valueVnd) || 0;
      totalCost += m.effectiveCost;
      if (m.netSurplus >= 0) profitCount++;
      else lossCount++;
    }
    const totalSurplus = totalValue - totalCost;
    const avgMargin = totalValue > 0 ? (totalSurplus / totalValue) * 100 : 0;
    return { totalValue, totalCost, totalSurplus, avgMargin, profitCount, lossCount };
  }, [contracts]);

  const openBudgetModal = (c: ContractBudgetDTO) => {
    setSelectedId(c.id);
    setEditValueVnd(String(c.valueVnd || 0));
    setEditItems(parseBudgetItems(c.budgetItemsJson));
    setEditSplit(parseProfitSplit(c.profitSplitJson));
  };

  const applyStandardTemplate = () => {
    setEditItems([
      {
        id: `tpl-1-${Date.now()}`,
        category: "Đặt linh kiện / Phụ tùng",
        name: "Đặt mua linh kiện / phụ tùng thay thế (OEM/OES)",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
      {
        id: `tpl-2-${Date.now()}`,
        category: "Vận chuyển / Hải quan",
        name: "Phí vận chuyển, giao nhận, thông quan",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
      {
        id: `tpl-3-${Date.now()}`,
        category: "Nhân công / Công tác phí",
        name: "Công tác phí, đi lại, ăn ở kỹ sư thi công",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
      {
        id: `tpl-4-${Date.now()}`,
        category: "Thuê cẩu / Thiết bị hỗ trợ",
        name: "Thuê xe nâng / cẩu / vật tư phụ hiện trường",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
      {
        id: `tpl-5-${Date.now()}`,
        category: "Chi phí phát sinh thi công",
        name: "Chi phí phát sinh ngoài dự kiến khi thi công",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
      {
        id: `tpl-6-${Date.now()}`,
        category: "Thuế / Hoa hồng / Khác",
        name: "Thuế, nghiệm thu, chi phí tiếp khách / khác",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
    ]);
    toast.success("Đã nạp khung 6 khoản chi phí chuẩn Maintech!");
  };

  const addCostRow = () => {
    setEditItems((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length}`,
        category: "Chi phí phát sinh thi công",
        name: "",
        estimatedVnd: 0,
        actualVnd: 0,
        note: "",
      },
    ]);
  };

  const updateCostRow = (id: string, field: keyof BudgetCostItem, val: string) => {
    setEditItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              [field]: field === "estimatedVnd" || field === "actualVnd" ? Number(val) || 0 : val,
            }
          : it
      )
    );
  };

  const removeCostRow = (id: string) => {
    setEditItems((prev) => prev.filter((it) => it.id !== id));
  };

  const modalValue = Number(editValueVnd) || 0;
  const modalEstTotal = editItems.reduce((s, it) => s + (Number(it.estimatedVnd) || 0), 0);
  const modalActTotal = editItems.reduce((s, it) => s + (Number(it.actualVnd) || 0), 0);
  const modalEffectiveCost = editItems.reduce(
    (s, it) => s + ((Number(it.actualVnd) || 0) > 0 ? Number(it.actualVnd) : Number(it.estimatedVnd) || 0),
    0
  );
  const modalSurplus = modalValue - modalEffectiveCost;
  const modalMarginPct = modalValue > 0 ? (modalSurplus / modalValue) * 100 : 0;
  const splitSumPct =
    editSplit.salaryOpsPct + editSplit.bonusPct + editSplit.reservePct + editSplit.companyProfitPct;

  const handleSaveBudget = async () => {
    if (!selectedContract) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/crm/contracts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedContract.id,
          valueVnd: modalValue,
          budgetItems: editItems,
          profitSplit: editSplit,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu dự toán!");
        return;
      }
      setContracts((prev) =>
        prev.map((c) =>
          c.id === selectedContract.id
            ? {
                ...c,
                valueVnd: data.contract.valueVnd,
                budgetItemsJson: data.contract.budgetItemsJson,
                profitSplitJson: data.contract.profitSplitJson,
              }
            : c
        )
      );
      toast.success("Đã lưu Bảng Dự toán & Lãi/Lỗ Hợp đồng!");
      setSelectedId(null);
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Executive Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Tổng Giá Trị Hợp Đồng
          </div>
          <div className="mt-1 text-lg font-extrabold text-slate-900">{formatVnd(summary.totalValue)}</div>
          <div className="mt-1 text-[11px] text-slate-500">{contracts.length} hợp đồng đang theo dõi</div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 shadow-2xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            Tổng Chi Phí Dự Toán / Thực Chi
          </div>
          <div className="mt-1 text-lg font-extrabold text-amber-800">{formatVnd(summary.totalCost)}</div>
          <div className="mt-1 text-[11px] text-amber-700/80">Linh kiện, vận chuyển, thi công, phát sinh</div>
        </div>

        <div
          className={`rounded-xl border p-4 shadow-2xs ${
            summary.totalSurplus >= 0
              ? "border-emerald-200 bg-emerald-50/50"
              : "border-rose-200 bg-rose-50/60"
          }`}
        >
          <div
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              summary.totalSurplus >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            Tổng Tiền Dư Hợp Đồng (Lãi / Lỗ)
          </div>
          <div
            className={`mt-1 text-lg font-extrabold flex items-center gap-1.5 ${
              summary.totalSurplus >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {summary.totalSurplus >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            {summary.totalSurplus >= 0 ? "+" : ""}
            {formatVnd(summary.totalSurplus)}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">
            Nguồn chi lương, thưởng &amp; lợi nhuận công ty
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Biên Lợi Nhuận Trung Bình
          </div>
          <div
            className={`mt-1 text-lg font-extrabold ${
              summary.avgMargin >= 20
                ? "text-emerald-700"
                : summary.avgMargin >= 0
                ? "text-amber-700"
                : "text-rose-700"
            }`}
          >
            {summary.avgMargin.toFixed(1)}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {summary.profitCount} HĐ có lãi •{" "}
            <span className={summary.lossCount > 0 ? "font-bold text-rose-600" : ""}>
              {summary.lossCount} HĐ cảnh báo lỗ
            </span>
          </div>
        </div>
      </div>

      {/* Contract Cards */}
      {filteredContracts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Briefcase size={28} className="mx-auto text-slate-400" />
          <h3 className="mt-2 text-sm font-bold text-slate-800">Chưa có hợp đồng nào để lập dự toán</h3>
          <p className="mt-1 text-xs text-slate-500">
            Anh vào mục Khách hàng &amp; HĐ (CRM) tạo hợp đồng (ví dụ 300 triệu), sau đó bấm vào đây để nhập chi tiết chi phí linh kiện, vận chuyển, phát sinh và tính lãi/lỗ.
          </p>
          <Link
            href="/admin/crm"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#a60d25]"
          >
            <Plus size={14} /> Tạo Hợp đồng mới trong CRM
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredContracts.map((c) => {
            const m = calcContractMetrics(c);
            const split = parseProfitSplit(c.profitSplitJson);
            const costRatio = c.valueVnd > 0 ? Math.min(100, Math.round((m.effectiveCost / c.valueVnd) * 100)) : 0;
            const isProfit = m.netSurplus >= 0;

            return (
              <div
                key={c.id}
                onClick={() => openBudgetModal(c)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-[#C8102E]/60 hover:shadow-md flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {c.contractCode && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            {c.contractCode}
                          </span>
                        )}
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          {c.serviceType}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-bold text-slate-900 line-clamp-1">{c.title}</h4>
                      <p className="text-[11px] text-slate-500">{c.customer.companyName}</p>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        isProfit
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {isProfit ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                      {isProfit ? `Lãi ${m.marginPct.toFixed(1)}%` : `LỖ ${Math.abs(m.marginPct).toFixed(1)}%`}
                    </span>
                  </div>

                  {/* Cost vs Value Progress */}
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">
                        Chi phí ({m.items.length} hạng mục): <strong className="text-slate-800">{formatVnd(m.effectiveCost)}</strong>
                      </span>
                      <span className="font-semibold text-slate-700">HĐ: {formatVnd(c.valueVnd)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isProfit ? (costRatio > 80 ? "bg-amber-500" : "bg-emerald-500") : "bg-rose-600"
                        }`}
                        style={{ width: `${costRatio}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Surplus & Quick Allocation Preview */}
                <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">Tiền dư hợp đồng</div>
                    <div
                      className={`text-sm font-extrabold ${
                        isProfit ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {isProfit ? "+" : ""}
                      {formatVnd(m.netSurplus)}
                    </div>
                    {isProfit && m.netSurplus > 0 && (
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        Lương/VH: {formatVnd((m.netSurplus * split.salaryOpsPct) / 100)} • Thưởng:{" "}
                        {formatVnd((m.netSurplus * split.bonusPct) / 100)}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                  >
                    <Calculator size={13} /> Dự toán chi tiết
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Budget & P&L Modal */}
      {selectedContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between bg-[#0B1221] px-5 py-4 text-white">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Calculator size={18} className="text-amber-400 shrink-0" />
                  <h3 className="text-sm sm:text-base font-bold truncate">
                    Dự toán Kinh phí &amp; Lãi/Lỗ: {selectedContract.title}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                  {selectedContract.contractCode ? `${selectedContract.contractCode} • ` : ""}
                  {selectedContract.customer.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* Top Row: Editable Contract Value + Live P&L */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="block text-[11px] font-bold uppercase text-slate-600">
                    Giá trị Hợp đồng (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000000"
                    value={editValueVnd}
                    onChange={(e) => setEditValueVnd(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-extrabold text-slate-900 outline-none focus:border-[#C8102E]"
                  />
                  <div className="mt-1 text-[11px] text-slate-500">{formatVnd(modalValue)}</div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-amber-800">Tổng Chi Phí Hợp Đồng</div>
                  <div className="mt-1.5 text-lg font-extrabold text-amber-900">
                    {formatVnd(modalEffectiveCost)}
                  </div>
                  <div className="mt-1 text-[11px] text-amber-800/80">
                    Dự toán: {formatVnd(modalEstTotal)} • Thực chi: {formatVnd(modalActTotal)}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    modalSurplus >= 0
                      ? "border-emerald-300 bg-emerald-50"
                      : "border-rose-300 bg-rose-50"
                  }`}
                >
                  <div
                    className={`text-[11px] font-bold uppercase flex items-center justify-between ${
                      modalSurplus >= 0 ? "text-emerald-800" : "text-rose-800"
                    }`}
                  >
                    <span>Tiền Dư (Lãi / Lỗ)</span>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px]">
                      {modalSurplus >= 0 ? "CÓ LÃI" : "THUA LỖ"}
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 text-lg font-extrabold ${
                      modalSurplus >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {modalSurplus >= 0 ? "+" : ""}
                    {formatVnd(modalSurplus)}
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-slate-700">
                    Biên lợi nhuận: {modalMarginPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Cost Items Table */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                      Chi tiết các khoản chi thi công hợp đồng
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Nếu chưa nhập Thực chi, hệ thống tự tính theo Dự toán; khi có Thực chi sẽ ưu tiên tính theo Thực chi.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={applyStandardTemplate}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <Sparkles size={13} /> Nạp khung 6 chi phí chuẩn
                    </button>
                    <button
                      type="button"
                      onClick={addCostRow}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                    >
                      <Plus size={13} /> Thêm khoản chi
                    </button>
                  </div>
                </div>

                {editItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    Chưa có hạng mục chi phí nào. Bấm <strong>&quot;Nạp khung 6 chi phí chuẩn&quot;</strong> để tạo nhanh bảng dự toán linh kiện, vận chuyển, nhân công, phát sinh...
                  </div>
                ) : (
                  <div className="space-y-2">
                    {editItems.map((it) => (
                      <div
                        key={it.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 items-center"
                      >
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-semibold text-slate-500 sm:hidden">Nhóm chi phí</label>
                          <select
                            value={it.category}
                            onChange={(e) => updateCostRow(it.id, "category", e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[#C8102E]"
                          >
                            {COST_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-semibold text-slate-500 sm:hidden">Tên hạng mục</label>
                          <input
                            type="text"
                            value={it.name}
                            onChange={(e) => updateCostRow(it.id, "name", e.target.value)}
                            placeholder="VD: Mua cảm biến Kalmar, phí ship..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#C8102E]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500">Dự toán (VNĐ)</label>
                          <input
                            type="number"
                            min="0"
                            step="500000"
                            value={it.estimatedVnd}
                            onChange={(e) => updateCostRow(it.id, "estimatedVnd", e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#C8102E]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-semibold text-slate-500">Thực chi (VNĐ)</label>
                          <input
                            type="number"
                            min="0"
                            step="500000"
                            value={it.actualVnd}
                            onChange={(e) => updateCostRow(it.id, "actualVnd", e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-amber-800 outline-none focus:border-[#C8102E]"
                          />
                        </div>

                        <div className="sm:col-span-2 flex items-end gap-1.5">
                          <div className="flex-1 min-w-0">
                            <label className="block text-[10px] font-semibold text-slate-500">Ghi chú</label>
                            <input
                              type="text"
                              value={it.note || ""}
                              onChange={(e) => updateCostRow(it.id, "note", e.target.value)}
                              placeholder="NCC / Ghi chú"
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCostRow(it.id)}
                            title="Xóa dòng"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Director Surplus Allocation Box */}
              <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/60 to-sky-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PiggyBank size={18} className="text-emerald-700" />
                    <div>
                      <h4 className="text-xs font-bold uppercase text-slate-900">
                        Phân bổ Tiền dư Hợp đồng cho Giám đốc
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        Tùy chỉnh tỷ lệ % để xem ngay hợp đồng này trích được bao nhiêu trả lương, thưởng và lợi nhuận công ty.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      splitSumPct === 100
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    Tổng tỷ lệ: {splitSumPct}% {splitSumPct !== 100 ? "(Nên = 100%)" : "✓"}
                  </span>
                </div>

                {modalSurplus <= 0 ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 flex items-center gap-2">
                    <AlertTriangle size={16} />
                    Hợp đồng hiện chưa có tiền dư (đang hòa vốn hoặc lỗ {formatVnd(Math.abs(modalSurplus))}) — cần rà soát lại giá báo hoặc cắt giảm chi phí phát sinh!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {[
                      {
                        key: "salaryOpsPct" as const,
                        label: "Trả lương & Chi phí công ty",
                        color: "text-blue-700",
                      },
                      {
                        key: "bonusPct" as const,
                        label: "Thưởng kỹ sư / Thi công",
                        color: "text-emerald-700",
                      },
                      {
                        key: "reservePct" as const,
                        label: "Quỹ dự phòng / Xoay vốn",
                        color: "text-amber-700",
                      },
                      {
                        key: "companyProfitPct" as const,
                        label: "Lợi nhuận giữ lại công ty",
                        color: "text-purple-700",
                      },
                    ].map((bucket) => {
                      const pct = editSplit[bucket.key];
                      const vnd = (modalSurplus * pct) / 100;
                      return (
                        <div key={bucket.key} className="rounded-xl border border-white bg-white/90 p-3 shadow-2xs">
                          <div className="text-[11px] font-semibold text-slate-600">{bucket.label}</div>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={pct}
                              onChange={(e) =>
                                setEditSplit((prev) => ({
                                  ...prev,
                                  [bucket.key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                }))
                              }
                              className="w-16 rounded-md border border-slate-200 px-2 py-1 text-xs font-bold text-slate-900 outline-none focus:border-[#C8102E]"
                            />
                            <span className="text-xs font-bold text-slate-500">%</span>
                          </div>
                          <div className={`mt-1.5 text-sm font-extrabold ${bucket.color}`}>{formatVnd(vnd)}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveBudget}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#a60d25] disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Lưu Dự toán &amp; Lãi/Lỗ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
