"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Clock,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Loader2,
  FileText,
  Download,
  Users,
  Eye,
  CreditCard,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  Landmark,
  Banknote,
  Smartphone,
} from "lucide-react";
import ContractBudgetTab, { ContractBudgetDTO } from "./ContractBudgetTab";
import ReconciliationTab, { DocumentFeeDTO, StaffPayrollSummaryDTO } from "./ReconciliationTab";

export interface DebtItem {
  id: string;
  label: string;
  sublabel?: string;
  amountVnd: number;
  paid: boolean;
  paidAt?: string | null;
}

export interface FinanceRecordDTO {
  id: number;
  code: string | null;
  type: string;
  category: string;
  title: string;
  amountVnd: number;
  status: string;
  recordDate: string;
  dueDate: string | null;
  contractId: number | null;
  contract: {
    id: number;
    contractCode: string | null;
    title: string;
    customer: { companyName: string };
  } | null;
  itemsJson: string | null;
  notes: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
  approvalStatus?: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ContractOption extends ContractBudgetDTO {}

const INCOME_CATEGORIES = [
  "Thanh toán hợp đồng",
  "Tạm ứng dự án",
  "Bán phụ tùng & vật tư",
  "Sửa chữa sự cố",
  "Thu khác",
];

const EXPENSE_CATEGORIES = [
  "Nợ lương nhân viên",
  "Nợ ngân hàng",
  "Nợ hợp đồng / Nhà cung cấp",
  "Nợ thuế & BHXH",
  "Mua vật tư / Phụ tùng",
  "Công tác & Thi công",
  "Lương & Thưởng kỹ sư",
  "Vận hành văn phòng",
  "Chi khác",
];

const STATUS_OPTIONS = ["Đã thanh toán", "Công nợ (Chờ thu)", "Chờ chi", "Đang trả dần"];

const PAYMENT_METHODS = [
  "Chuyển khoản ngân hàng",
  "Tiền mặt",
  "Thẻ tín dụng / Ghi nợ",
  "Ví điện tử / Khác",
];

function extractPaymentMethod(notes: string | null): { raw: string; method: string; account: string } | null {
  if (!notes) return null;
  const m = notes.match(/\[PTTT:\s*([^\]]+)\]/);
  if (!m) return null;
  const raw = m[1].trim();
  const parts = raw.split("•").map((s) => s.trim());
  return {
    raw,
    method: parts[0] || raw,
    account: parts.slice(1).join(" • "),
  };
}

function stripPaymentMethod(notes: string | null): string {
  if (!notes) return "";
  return notes.replace(/\[PTTT:[^\]]*\]\s*/g, "").trim();
}

function buildPaymentTag(method: string, account: string): string {
  const m = method.trim();
  const a = account.trim();
  if (!m) return "";
  return a ? `${m} • ${a}` : m;
}

function getSourceLink(r: FinanceRecordDTO): { href: string; label: string } | null {
  if (r.code && r.code.startsWith("PHI-")) {
    return { href: "/admin/documents", label: "Mở Hồ sơ / HĐ gốc" };
  }
  if (r.contractId || r.contract) {
    return { href: "/admin/crm", label: "Mở Hợp đồng CRM" };
  }
  if (r.code && r.code.startsWith("LUONG-")) {
    return { href: "/admin/staff", label: "Mở Nhân sự & Lương" };
  }
  return null;
}

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

function formatVndInput(val: string | number | null | undefined): string {
  const digits = String(val ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function parseVndInput(val: string): string {
  return val.replace(/\D/g, "");
}

function formatVnDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const iso = dateStr.slice(0, 10);
  const parts = iso.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

function formatVnDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return formatVnDate(dateStr);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return formatVnDate(dateStr);
  }
}

function parseItems(itemsJson: string | null): DebtItem[] {
  if (!itemsJson) return [];
  try {
    const arr = JSON.parse(itemsJson);
    if (Array.isArray(arr)) return arr;
  } catch {}
  return [];
}

function getPaidAndRemaining(r: FinanceRecordDTO) {
  const items = parseItems(r.itemsJson);
  if (items.length > 0) {
    const paid = items.filter((i) => i.paid).reduce((s, i) => s + (i.amountVnd || 0), 0);
    const total = items.reduce((s, i) => s + (i.amountVnd || 0), 0);
    return { paid, remaining: Math.max(0, total - paid), total, items };
  }
  if (r.status === "Đã thanh toán") {
    return { paid: r.amountVnd, remaining: 0, total: r.amountVnd, items: [] };
  }
  return { paid: 0, remaining: r.amountVnd, total: r.amountVnd, items: [] };
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return null;
  return Math.ceil((d - Date.now()) / (24 * 60 * 60 * 1000));
}

function isOverdue(dueDate: string | null, status: string) {
  if (!dueDate || status === "Đã thanh toán") return false;
  const d = daysUntil(dueDate);
  return d !== null && d < 0;
}

function isFutureRenewal(r: FinanceRecordDTO): boolean {
  if (r.status === "Đã thanh toán" || !r.dueDate) return false;
  const d = daysUntil(r.dueDate);
  return d !== null && d > 60;
}

const EMPTY_FORM = {
  id: undefined as number | undefined,
  code: "",
  type: "THU",
  category: INCOME_CATEGORIES[0],
  title: "",
  amountVnd: "",
  status: "Đã thanh toán",
  recordDate: new Date().toISOString().slice(0, 10),
  dueDate: "",
  contractId: "",
  paymentMethod: "",
  paymentAccount: "",
  items: [] as DebtItem[],
  notes: "",
};

export default function FinanceManagerClient({
  initialRecords,
  contractOptions,
  canViewBudget = false,
  canApprove = false,
  documentsWithFee = [],
  staffPayrollSummary = null,
}: {
  initialRecords: FinanceRecordDTO[];
  contractOptions: ContractOption[];
  canViewBudget?: boolean;
  canApprove?: boolean;
  documentsWithFee?: DocumentFeeDTO[];
  staffPayrollSummary?: StaffPayrollSummaryDTO | null;
}) {
  const router = useRouter();
  const [records, setRecords] = useState<FinanceRecordDTO[]>(initialRecords);
  useEffect(() => setRecords(initialRecords), [initialRecords]);

  const [activeTab, setActiveTab] = useState<"cashflow" | "statement" | "debts" | "budgets" | "reconcile">("cashflow");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [generatingPayroll, setGeneratingPayroll] = useState(false);

  // Detail modal for clicking a debt to inspect & pay per person/item
  const [detailDebtId, setDetailDebtId] = useState<number | null>(null);
  const [togglingItemId, setTogglingItemId] = useState<string | null>(null);

  // Payment / VietQR modal for quick bank transfer & payment confirmation
  const [payRecord, setPayRecord] = useState<FinanceRecordDTO | null>(null);
  const [payMethod, setPayMethod] = useState<string>("Chuyển khoản ngân hàng");
  const [payBank, setPayBank] = useState("VCB");
  const [payAccount, setPayAccount] = useState("");
  const [payAccountName, setPayAccountName] = useState("");
  const [payingConfirm, setPayingConfirm] = useState(false);

  // Custom in-app confirmation modal (replaces native browser confirm())
  const [confirmAction, setConfirmAction] = useState<{
    type: "revert" | "delete";
    record: FinanceRecordDTO;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const detailDebt = useMemo(
    () => records.find((r) => r.id === detailDebtId) || null,
    [records, detailDebtId]
  );

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.recordDate) set.add(r.recordDate.slice(0, 7));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [records]);

  const stats = useMemo(() => {
    let realIncome = 0;
    let realExpense = 0;
    let receivable = 0;
    let payableRemaining = 0;

    for (const r of records) {
      const { paid, remaining } = getPaidAndRemaining(r);
      if (r.type === "THU") {
        realIncome += paid;
        receivable += remaining;
      } else {
        realExpense += paid;
        payableRemaining += remaining;
      }
    }
    return {
      realIncome,
      realExpense,
      netCashflow: realIncome - realExpense,
      receivable,
      payableRemaining,
    };
  }, [records]);

  const debtRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const isDebt =
        r.type === "CHI" &&
        (r.status !== "Đã thanh toán" ||
          r.category.toLowerCase().includes("nợ") ||
          Boolean(r.itemsJson));
      if (!isDebt) return false;
      if (q) {
        const hay = [r.code, r.title, r.category, r.contract?.title, r.contract?.customer?.companyName]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (monthFilter !== "all" && r.recordDate.slice(0, 7) !== monthFilter) return false;
      if (q) {
        const hay = [
          r.code,
          r.title,
          r.category,
          r.contract?.title,
          r.contract?.contractCode,
          r.contract?.customer?.companyName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, typeFilter, statusFilter, monthFilter]);

  const exportCashflowCsv = () => {
    const header = [
      "Mã phiếu",
      "Loại",
      "Phân loại",
      "Nội dung",
      "Hợp đồng / Khách hàng",
      "Ngày ghi nhận",
      "Hạn thanh toán",
      "Số tiền (VND)",
      "Trạng thái",
      "Ghi chú",
    ];
    const rows = filteredRecords.map((r) => [
      r.code || "",
      r.type,
      r.category,
      r.title,
      r.contract ? `${r.contract.customer?.companyName || ""} - ${r.contract.title}` : "",
      r.recordDate.slice(0, 10),
      r.dueDate ? r.dueDate.slice(0, 10) : "",
      r.type === "THU" ? r.amountVnd : -r.amountVnd,
      r.status,
      r.notes || "",
    ]);
    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Maintech_So_Thu_Chi_${monthFilter === "all" ? "Tat_ca" : monthFilter}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Đã xuất sổ lịch sử Thu – Chi (Excel CSV)!");
  };

  const openNewModal = (type: "THU" | "CHI", presetDebt = false) => {
    const prefix = type === "THU" ? "PT" : presetDebt ? "NO" : "PC";
    const ym = new Date().toISOString().slice(2, 7).replace("-", "");
    const nextCode = `${prefix}-${ym}-${String(records.length + 1).padStart(3, "0")}`;
    setForm({
      ...EMPTY_FORM,
      code: nextCode,
      type,
      category: type === "THU" ? INCOME_CATEGORIES[0] : presetDebt ? "Nợ ngân hàng" : "Mua vật tư / Phụ tùng",
      status: presetDebt ? "Chờ chi" : "Đã thanh toán",
      recordDate: new Date().toISOString().slice(0, 10),
      items: presetDebt
        ? [{ id: `item-${Date.now()}`, label: "", sublabel: "", amountVnd: 0, paid: false }]
        : [],
    });
    setModalOpen(true);
  };

  const openEditModal = (r: FinanceRecordDTO) => {
    const pm = extractPaymentMethod(r.notes);
    setForm({
      id: r.id,
      code: r.code || "",
      type: r.type,
      category: r.category,
      title: r.title,
      amountVnd: String(r.amountVnd),
      status: r.status,
      recordDate: r.recordDate.slice(0, 10),
      dueDate: r.dueDate ? r.dueDate.slice(0, 10) : "",
      contractId: r.contractId ? String(r.contractId) : "",
      paymentMethod: pm?.method || "",
      paymentAccount: pm?.account || "",
      items: parseItems(r.itemsJson),
      notes: stripPaymentMethod(r.notes),
    });
    setModalOpen(true);
  };

  const handleGeneratePayroll = async () => {
    setGeneratingPayroll(true);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generatePayroll" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể tạo kỳ lương!");
        return;
      }
      setRecords((prev) => [data.record, ...prev]);
      setActiveTab("debts");
      setDetailDebtId(data.record.id);
      toast.success("Đã tạo Bảng nợ lương tháng này từ danh sách Nhân sự!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setGeneratingPayroll(false);
    }
  };

  const handleToggleItemPaid = async (recordId: number, itemId: string) => {
    setTogglingItemId(itemId);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleItem", id: recordId, itemId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể cập nhật!");
        return;
      }
      setRecords((prev) => prev.map((r) => (r.id === recordId ? data.record : r)));
      toast.success("Đã cập nhật tiến độ thanh toán!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối!");
    } finally {
      setTogglingItemId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const pmTag = buildPaymentTag(form.paymentMethod, form.paymentAccount);
      const cleanNotes = stripPaymentMethod(form.notes);
      const mergedNotes = pmTag ? `[PTTT: ${pmTag}]${cleanNotes ? ` ${cleanNotes}` : ""}` : cleanNotes;
      const res = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, notes: mergedNotes }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu phiếu!");
        return;
      }
      if (form.id) {
        setRecords((prev) => prev.map((item) => (item.id === data.record.id ? data.record : item)));
      } else {
        setRecords((prev) => [data.record, ...prev]);
      }
      toast.success(form.id ? "Đã cập nhật phiếu tài chính!" : "Đã ghi nhận phiếu mới!");
      setModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveReject = async (r: FinanceRecordDTO, action: "approve" | "reject") => {
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể phê duyệt!");
        return;
      }
      setRecords((prev) => prev.map((item) => (item.id === r.id ? data.record : item)));
      toast.success(action === "approve" ? "Đã phê duyệt phiếu tài chính!" : "Đã từ chối phiếu!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    }
  };

  const pendingApprovals = useMemo(
    () => records.filter((r) => r.approvalStatus === "Chờ duyệt"),
    [records]
  );

  const handleMarkPaid = async (r: FinanceRecordDTO, paymentMethodTag?: string) => {
    if (r.approvalStatus === "Chờ duyệt" && !canApprove) {
      toast.error("Phiếu đang chờ Giám đốc phê duyệt, chưa thể xác nhận thanh toán!");
      return;
    }
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: r.id,
          status: "Đã thanh toán",
          ...(paymentMethodTag ? { paymentMethodTag } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể cập nhật!");
        return;
      }
      setRecords((prev) => prev.map((item) => (item.id === r.id ? data.record : item)));
      toast.success("Đã xác nhận thanh toán toàn bộ!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối!");
    }
  };

  const handleRevertPaid = (r: FinanceRecordDTO) => {
    setConfirmAction({ type: "revert", record: r });
  };

  const executeRevertPaid = async (r: FinanceRecordDTO) => {
    const nextStatus = r.type === "CHI" ? "Chờ chi" : "Công nợ (Chờ thu)";
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể hoàn tác!");
        return;
      }
      setRecords((prev) => prev.map((item) => (item.id === r.id ? data.record : item)));
      toast.success(`Đã chuyển về "${nextStatus}"!`);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối!");
    }
  };

  // Bank-statement style grouped transactions by date (newest first)
  const statementGroups = useMemo(() => {
    const map = new Map<string, { dateKey: string; displayDate: string; netVnd: number; items: FinanceRecordDTO[] }>();
    filteredRecords.forEach((r) => {
      const dateKey = (r.recordDate || r.createdAt || "").slice(0, 10) || "0000-00-00";
      const cur = map.get(dateKey) || {
        dateKey,
        displayDate: formatVnDate(dateKey),
        netVnd: 0,
        items: [],
      };
      cur.items.push(r);
      cur.netVnd += r.type === "THU" ? r.amountVnd : -r.amountVnd;
      map.set(dateKey, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [filteredRecords]);

  const handleDelete = (r: FinanceRecordDTO) => {
    setConfirmAction({ type: "delete", record: r });
  };

  const executeDelete = async (r: FinanceRecordDTO) => {
    try {
      const res = await fetch(`/api/admin/finance?id=${r.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể xóa!");
        return;
      }
      setRecords((prev) => prev.filter((item) => item.id !== r.id));
      if (detailDebtId === r.id) setDetailDebtId(null);
      toast.success("Đã xóa phiếu!");
      router.refresh();
    } catch {
      toast.error("Lỗi khi xóa!");
    }
  };

  const categories = form.type === "THU" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-4">
      {/* 4 Financial KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          icon={<TrendingUp className="text-emerald-600" size={18} />}
          bg="bg-emerald-50"
          label="Thực thu (Tiền đã về)"
          value={formatVnd(stats.realIncome)}
          valueClass="text-emerald-700"
          sub={`Công nợ khách chờ thu: ${formatVnd(stats.receivable)}`}
        />
        <KpiCard
          icon={<TrendingDown className="text-rose-600" size={18} />}
          bg="bg-rose-50"
          label="Thực chi (Đã thanh toán)"
          value={formatVnd(stats.realExpense)}
          valueClass="text-rose-700"
          sub="Đã gồm các khoản lương/chi đã trả"
        />
        <KpiCard
          icon={<Wallet className="text-blue-600" size={18} />}
          bg="bg-blue-50"
          label="Dòng tiền ròng (Thu − Chi)"
          value={formatVnd(stats.netCashflow)}
          valueClass={stats.netCashflow >= 0 ? "text-slate-900" : "text-red-600"}
          sub="Tiền mặt thực tế sau thu chi"
        />
        <KpiCard
          icon={<CreditCard className={stats.payableRemaining > 0 ? "text-amber-600" : "text-slate-400"} size={18} />}
          bg={stats.payableRemaining > 0 ? "bg-amber-50" : "bg-slate-100"}
          label="Khoản nợ phải trả (Còn lại)"
          value={formatVnd(stats.payableRemaining)}
          valueClass="text-amber-700"
          sub="Nợ lương, ngân hàng, hợp đồng..."
        />
      </div>

      {/* Pending Approvals Banner for Director / Manager */}
      {pendingApprovals.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-600 shrink-0" />
            <span>
              Đang có <strong>{pendingApprovals.length} phiếu Tài chính</strong> do nhân viên tạo đang <strong>chờ Giám đốc phê duyệt</strong> trước khi thanh toán.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("cashflow")}
            className="rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
          >
            Xem &amp; Duyệt ngay
          </button>
        </div>
      )}

      {/* Tabs + Toolbar */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("cashflow")}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                activeTab === "cashflow" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Sổ Thu – Chi ({records.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("statement")}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                activeTab === "statement" ? "bg-white text-teal-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              🧾 Sao kê GD ({records.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("debts")}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                activeTab === "debts" ? "bg-white text-[#C8102E] shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Khoản Nợ Phải Trả ({debtRecords.length})
            </button>
            {canViewBudget && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("budgets")}
                  className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                    activeTab === "budgets" ? "bg-white text-[#C8102E] shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  🔒 Dự toán &amp; Lãi/Lỗ HĐ ({contractOptions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("reconcile")}
                  className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                    activeTab === "reconcile" ? "bg-white text-[#C8102E] shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  ⚖️ Đối chiếu Hệ thống
                </button>
              </>
            )}
        </div>

        {activeTab !== "reconcile" && (
        <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[200px]">
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã phiếu, khoản nợ, hợp đồng..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#C8102E] focus:bg-white"
            />
          </div>

          {(activeTab === "cashflow" || activeTab === "statement") && (
            <>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
              >
                <option value="all">Thu &amp; Chi</option>
                <option value="THU">Chỉ Thu</option>
                <option value="CHI">Chỉ Chi</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
              >
                <option value="all">Tất cả trạng thái</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
              >
                <option value="all">Tất cả tháng</option>
                {monthOptions.map((m) => (
                  <option key={m} value={m}>Tháng {m.slice(5, 7)}/{m.slice(0, 4)}</option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/trash?tab=FINANCE"
            title="Xem phiếu Thu – Chi đã xóa trong 30 ngày"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-600 whitespace-nowrap"
          >
            <Trash2 size={13} /> Thùng rác
          </Link>
          {activeTab === "debts" ? (
            <>
              <button
                type="button"
                disabled={generatingPayroll}
                onClick={handleGeneratePayroll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 whitespace-nowrap disabled:opacity-60"
              >
                {generatingPayroll ? <Loader2 size={14} className="animate-spin" /> : <Users size={14} />}
                Tạo Nợ Lương Tháng Này
              </button>
              <button
                type="button"
                onClick={() => openNewModal("CHI", true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
              >
                <Plus size={14} /> Thêm Khoản Nợ
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={exportCashflowCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Download size={14} /> Xuất Excel
              </button>
              <button
                type="button"
                onClick={() => openNewModal("THU")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700 whitespace-nowrap"
              >
                <Plus size={14} /> Thu
              </button>
              <button
                type="button"
                onClick={() => openNewModal("CHI")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
              >
                <Plus size={14} /> Chi
              </button>
            </>
          )}
        </div>
        </div>
        )}
      </div>

      {/* TAB 4: EXECUTIVE 3-WAY RECONCILIATION */}
      {canViewBudget && activeTab === "reconcile" && (
        <ReconciliationTab
          records={records}
          contracts={contractOptions}
          documentsWithFee={documentsWithFee}
          staffPayrollSummary={staffPayrollSummary}
          onSyncedRecord={(rec) => {
            setRecords((prev) => {
              const exists = prev.some((r) => r.id === rec.id);
              return exists ? prev.map((r) => (r.id === rec.id ? rec : r)) : [rec, ...prev];
            });
            router.refresh();
          }}
        />
      )}

      {/* TAB 3: CONTRACT BUDGET & P&L (EXECUTIVE ONLY) */}
      {canViewBudget && activeTab === "budgets" && (
        <ContractBudgetTab initialContracts={contractOptions} search={search} />
      )}

      {/* TAB 2: DEBTS & PAYROLL CARDS */}
      {activeTab === "debts" && (
        <div className="space-y-3">
          {debtRecords.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white py-12 text-center">
              <p className="text-sm font-medium text-slate-600">Chưa có khoản nợ phải trả nào.</p>
              <p className="mt-1 text-xs text-slate-400">
                Bấm <b>&ldquo;Tạo Nợ Lương Tháng Này&rdquo;</b> (tự lấy lương từng nhân sự) hoặc <b>&ldquo;Thêm Khoản Nợ&rdquo;</b> (ngân hàng, hợp đồng, nhà cung cấp).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {debtRecords.map((r) => {
                const { paid, remaining, total, items } = getPaidAndRemaining(r);
                const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
                const dLeft = daysUntil(r.dueDate);
                const overdue = isOverdue(r.dueDate, r.status);

                return (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs hover:border-slate-300 transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-[#C8102E]">
                            {r.category}
                          </span>
                          {r.code && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
                              {r.code}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            title="Sửa khoản nợ & chi tiết"
                            className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            title="Xóa"
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDetailDebtId(r.id)}
                        className="mt-2 block w-full text-left group"
                      >
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#C8102E] transition-colors">
                          {r.title}
                        </h3>
                        {r.contract && (
                          <div className="mt-0.5 text-xs text-slate-500">
                            HĐ: {r.contract.customer?.companyName} — {r.contract.title}
                          </div>
                        )}
                      </button>

                      {/* Remaining vs Total */}
                      <div className="mt-3 flex items-baseline justify-between">
                        <div>
                          <div className="text-[11px] text-slate-400">Còn nợ phải trả</div>
                          <div className={`text-xl font-black ${remaining === 0 ? "text-emerald-600" : "text-[#C8102E]"}`}>
                            {formatVnd(remaining)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-slate-400">Tổng khoản nợ</div>
                          <div className="text-sm font-bold text-slate-700">{formatVnd(total)}</div>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="mt-2.5">
                        <div className="mb-1 flex justify-between text-[11px]">
                          <span className="text-slate-500">Đã trả: <b>{formatVnd(paid)}</b> ({pct}%)</span>
                          {r.dueDate && r.status !== "Đã thanh toán" && (
                            <span className={`font-semibold ${overdue ? "text-red-600" : dLeft !== null && dLeft <= 7 ? "text-amber-600" : "text-slate-500"}`}>
                              {overdue
                                ? `Quá hạn ${Math.abs(dLeft || 0)} ngày`
                                : dLeft === 0
                                ? "Đến hạn hôm nay!"
                                : `Còn ${dLeft} ngày (${formatVnDate(r.dueDate)})`}
                            </span>
                          )}
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full transition-all duration-300 ${remaining === 0 ? "bg-emerald-500" : "bg-[#C8102E]"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3">
                      <button
                        type="button"
                        onClick={() => setDetailDebtId(r.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Eye size={13} />
                        {items.length > 0 ? `Xem chi tiết (${items.length} mục)` : "Xem chi tiết"}
                      </button>
                      {remaining > 0 ? (
                        isFutureRenewal(r) ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">
                            <Clock size={12} /> Chưa đến kỳ (còn {daysUntil(r.dueDate)} ngày)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPayRecord(r)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CreditCard size={13} /> Thanh toán
                          </button>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                          <CheckCircle2 size={14} /> Đã tất toán
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: BANK-STATEMENT STYLE TRANSACTION HISTORY (SAO KÊ GD) */}
      {activeTab === "statement" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Lịch sử giao dịch (Sao kê gọn)</h2>
              <p className="text-xs text-slate-500">
                Hiển thị gọn nội dung, phương thức thanh toán &amp; số tiền theo từng ngày — bấm vào dòng để xem chi tiết hoặc nhảy thẳng tới Hợp đồng / Hồ sơ.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: "Tất cả", dot: "" },
                { key: "CHI", label: "Chi tiêu", dot: "bg-rose-500" },
                { key: "THU", label: "Thu nhập", dot: "bg-emerald-500" },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setTypeFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    typeFilter === pill.key
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {pill.dot && <span className={`h-2 w-2 rounded-full ${pill.dot}`} />}
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {statementGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">
              Không có giao dịch nào phù hợp bộ lọc hiện tại.
            </div>
          ) : (
            <div className="space-y-4">
              {statementGroups.map((group) => (
                <div key={group.dateKey} className="space-y-1.5">
                  {/* Date Header Strip (Bank-statement style) */}
                  <div className="flex items-center justify-between rounded-xl bg-teal-50/80 border border-teal-100 px-4 py-2">
                    <span className="text-xs font-bold text-slate-800">{group.displayDate}</span>
                    <span
                      className={`text-xs font-extrabold ${
                        group.netVnd >= 0 ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {group.netVnd > 0 ? "+" : ""}
                      {formatVnd(group.netVnd)}
                    </span>
                  </div>

                  {/* Clean Transaction Rows */}
                  <div className="divide-y divide-slate-100 pl-1 sm:pl-2">
                    {group.items.map((r) => {
                      const pm = extractPaymentMethod(r.notes);
                      const sourceLink = getSourceLink(r);
                      return (
                        <div
                          key={r.id}
                          className="group flex items-start sm:items-center justify-between gap-3 py-3 px-2.5 rounded-xl hover:bg-slate-50/90 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setDetailDebtId(r.id)}
                                className="text-left text-sm font-bold text-slate-900 hover:text-[#C8102E] leading-snug"
                              >
                                {r.title}
                              </button>
                              {r.status !== "Đã thanh toán" && (
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                    isFutureRenewal(r)
                                      ? "bg-slate-100 border-slate-200 text-slate-600"
                                      : "bg-amber-50 border-amber-200 text-amber-700"
                                  }`}
                                >
                                  {isFutureRenewal(r)
                                    ? `Chưa đến kỳ (còn ${daysUntil(r.dueDate)} ngày)`
                                    : r.status}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                              <span>
                                {pm ? pm.raw : r.category}
                              </span>
                              {r.code && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono text-[11px] text-slate-600">{r.code}</span>
                                </>
                              )}
                              {r.contract && (
                                <>
                                  <span>•</span>
                                  <span className="text-slate-600">{r.contract.customer?.companyName}</span>
                                </>
                              )}
                              {sourceLink && (
                                <>
                                  <span>•</span>
                                  <Link
                                    href={sourceLink.href}
                                    className="inline-flex items-center gap-0.5 font-semibold text-[#C8102E] hover:underline"
                                  >
                                    {sourceLink.label} <ExternalLink size={11} />
                                  </Link>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                            <span
                              className={`text-sm sm:text-base font-extrabold whitespace-nowrap ${
                                r.type === "THU" ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {r.type === "THU" ? "+" : "-"}
                              {formatVnd(r.amountVnd)}
                            </span>

                            <div className="flex items-center gap-0.5">
                              {r.status !== "Đã thanh toán" && r.approvalStatus !== "Chờ duyệt" && !isFutureRenewal(r) && (
                                <button
                                  type="button"
                                  onClick={() => (r.type === "CHI" ? setPayRecord(r) : handleMarkPaid(r))}
                                  title="Thanh toán"
                                  className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                                >
                                  <CreditCard size={15} />
                                </button>
                              )}
                              {r.status === "Đã thanh toán" && (
                                <button
                                  type="button"
                                  onClick={() => handleRevertPaid(r)}
                                  title="Hoàn tác (Chuyển về Chưa thanh toán)"
                                  className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                                >
                                  <RotateCcw size={14} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditModal(r)}
                                title="Sửa giao dịch"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(r)}
                                title="Xóa giao dịch"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: FULL CASHFLOW HISTORY (MOBILE/IPAD CARDS + DESKTOP TABLE) */}
      {activeTab === "cashflow" && (
        <div className="space-y-3">
          {/* Mobile & iPad Card View (no horizontal scrollbar) */}
          <div className="space-y-3 lg:hidden">
            {filteredRecords.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
                Chưa có phiếu thu/chi nào. Bấm <b>&ldquo;+ Thu&rdquo;</b> hoặc <b>&ldquo;+ Chi&rdquo;</b> để bắt đầu theo dõi dòng tiền công ty!
              </div>
            ) : (
              filteredRecords.map((r) => {
                const overdue = isOverdue(r.dueDate, r.status);
                const items = parseItems(r.itemsJson);
                return (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              r.type === "THU" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {r.type}
                          </span>
                          {r.code && (
                            <span className="shrink-0 whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                              {r.code}
                            </span>
                          )}
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {r.category}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailDebtId(r.id)}
                          className="mt-1.5 text-left text-sm font-bold text-slate-900 hover:text-[#C8102E] leading-snug"
                        >
                          {r.title}
                        </button>
                      </div>
                      <span
                        className={`shrink-0 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          r.status === "Đã thanh toán"
                            ? "bg-emerald-50 text-emerald-700"
                            : isFutureRenewal(r)
                            ? "bg-slate-100 text-slate-600"
                            : overdue
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isFutureRenewal(r) ? `Chưa đến kỳ (còn ${daysUntil(r.dueDate)} ngày)` : r.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="text-xs text-slate-600 space-y-0.5">
                        <div>Ngày: <strong>{formatVnDate(r.recordDate)}</strong></div>
                        {r.dueDate && r.status !== "Đã thanh toán" && (
                          <div className={`text-[11px] font-semibold ${overdue ? "text-red-600" : "text-amber-600"}`}>
                            Hạn: {formatVnDate(r.dueDate)} {overdue ? "(Quá hạn)" : ""}
                          </div>
                        )}
                      </div>
                      <div className={`text-base font-extrabold ${r.type === "THU" ? "text-emerald-600" : "text-rose-600"}`}>
                        {r.type === "THU" ? "+" : "-"}
                        {formatVnd(r.amountVnd)}
                      </div>
                    </div>

                    {/* Audit & Approval info on Mobile/Compact Card */}
                    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 border border-slate-100">
                      <span>Nhập bởi <strong className="text-slate-700">@{r.createdBy || "admin"}</strong> • {formatVnDateTime(r.createdAt)}</span>
                      {extractPaymentMethod(r.notes) && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                          💳 {extractPaymentMethod(r.notes)?.raw}
                        </span>
                      )}
                      {r.approvalStatus === "Chờ duyệt" ? (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">⏳ Chờ Giám đốc duyệt</span>
                      ) : r.approvalStatus === "Từ chối" ? (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">✕ Từ chối</span>
                      ) : r.approvedBy ? (
                        <span className="text-emerald-600 font-medium">✓ Duyệt bởi @{r.approvedBy}</span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                      {getSourceLink(r) && (
                        <Link
                          href={getSourceLink(r)!.href}
                          className="mr-auto inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          <ExternalLink size={12} /> {getSourceLink(r)!.label}
                        </Link>
                      )}
                      {items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDetailDebtId(r.id)}
                          className="mr-auto rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700"
                        >
                          Chi tiết ({items.filter((i) => i.paid).length}/{items.length})
                        </button>
                      )}
                      {canApprove && r.approvalStatus === "Chờ duyệt" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApproveReject(r, "approve")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            ✓ Duyệt
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApproveReject(r, "reject")}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                          >
                            ✕ Từ chối
                          </button>
                        </>
                      )}
                      {r.status !== "Đã thanh toán" && r.approvalStatus !== "Chờ duyệt" && !isFutureRenewal(r) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (r.type === "CHI") {
                              setPayRecord(r);
                            } else {
                              handleMarkPaid(r);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CreditCard size={13} /> {r.type === "CHI" ? "Thanh toán" : "Đã thu"}
                        </button>
                      )}
                      {r.status === "Đã thanh toán" && (
                        <button
                          type="button"
                          onClick={() => handleRevertPaid(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                        >
                          <RotateCcw size={12} /> Hoàn tác
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil size={13} /> Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={13} /> Xóa
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Phiếu &amp; Nội dung</th>
                  <th className="px-4 py-3 whitespace-nowrap">Phân loại</th>
                  <th className="px-4 py-3 whitespace-nowrap">Ngày / Hạn TT</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Số tiền</th>
                  <th className="px-3 py-3 text-center whitespace-nowrap">Trạng thái</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                      Chưa có phiếu thu/chi nào. Bấm <b>&ldquo;+ Thu&rdquo;</b> hoặc <b>&ldquo;+ Chi&rdquo;</b> để bắt đầu theo dõi dòng tiền công ty!
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r) => {
                    const overdue = isOverdue(r.dueDate, r.status);
                    const items = parseItems(r.itemsJson);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                r.type === "THU" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {r.type}
                            </span>
                            <button
                              type="button"
                              onClick={() => setDetailDebtId(r.id)}
                              className="font-semibold text-slate-900 hover:text-[#C8102E] text-left"
                            >
                              {r.title}
                            </button>
                            {r.code && (
                              <span className="shrink-0 whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
                                {r.code}
                              </span>
                            )}
                            {items.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setDetailDebtId(r.id)}
                                className="shrink-0 whitespace-nowrap rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                {items.filter((i) => i.paid).length}/{items.length} mục
                              </button>
                            )}
                          </div>
                          {r.contract && (
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                              <FileText size={11} className="text-slate-400" />
                              <span>
                                {r.contract.customer?.companyName} — {r.contract.title}
                              </span>
                            </div>
                          )}
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                            <span>Nhập bởi <strong className="text-slate-600">@{r.createdBy || "admin"}</strong> • {formatVnDateTime(r.createdAt)}</span>
                            {extractPaymentMethod(r.notes) && (
                              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700">
                                💳 {extractPaymentMethod(r.notes)?.raw}
                              </span>
                            )}
                            {getSourceLink(r) && (
                              <Link
                                href={getSourceLink(r)!.href}
                                className="inline-flex items-center gap-0.5 font-semibold text-[#C8102E] hover:underline"
                              >
                                {getSourceLink(r)!.label} <ExternalLink size={10} />
                              </Link>
                            )}
                            {r.approvalStatus === "Chờ duyệt" ? (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">⏳ Chờ Giám đốc duyệt</span>
                            ) : r.approvalStatus === "Từ chối" ? (
                              <span className="rounded bg-red-100 px-1.5 py-0.5 font-bold text-red-700">✕ Từ chối ({r.approvedBy || "admin"})</span>
                            ) : r.approvedBy ? (
                              <span className="text-emerald-600 font-medium">✓ Duyệt bởi @{r.approvedBy}</span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{r.category}</td>

                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <div className="text-slate-700 font-medium">{formatVnDate(r.recordDate)}</div>
                          {r.dueDate && r.status !== "Đã thanh toán" && (
                            <div className={`text-[11px] font-semibold ${overdue ? "text-red-600" : "text-amber-600"}`}>
                              Hạn: {formatVnDate(r.dueDate)} {overdue ? "(Quá hạn)" : ""}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`text-sm font-bold ${
                              r.type === "THU" ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {r.type === "THU" ? "+" : "-"}
                            {formatVnd(r.amountVnd)}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              r.status === "Đã thanh toán"
                                ? "bg-emerald-50 text-emerald-700"
                                : isFutureRenewal(r)
                                ? "bg-slate-100 text-slate-600"
                                : overdue
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {isFutureRenewal(r) ? "Chưa đến kỳ" : r.status}
                          </span>
                          {isFutureRenewal(r) && (
                            <div className="mt-0.5 text-[10px] text-slate-400">
                              Nhắc trước 60 ngày
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {canApprove && r.approvalStatus === "Chờ duyệt" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveReject(r, "approve")}
                                  title="Phê duyệt phiếu"
                                  className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  ✓ Duyệt
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApproveReject(r, "reject")}
                                  title="Từ chối phiếu"
                                  className="rounded-lg bg-red-50 border border-red-200 px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-100"
                                >
                                  ✕
                                </button>
                              </>
                            )}
                            {r.status !== "Đã thanh toán" && r.approvalStatus !== "Chờ duyệt" && !isFutureRenewal(r) && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (r.type === "CHI") {
                                    setPayRecord(r);
                                  } else {
                                    handleMarkPaid(r);
                                  }
                                }}
                                title={r.type === "CHI" ? "Mở khung Thanh toán (VietQR / Xác nhận)" : "Xác nhận đã thu tiền"}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                <CreditCard size={13} /> {r.type === "CHI" ? "Thanh toán" : "Đã thu"}
                              </button>
                            )}
                            {r.status === "Đã thanh toán" && (
                              <button
                                type="button"
                                onClick={() => handleRevertPaid(r)}
                                title="Hoàn tác (Chuyển lại về Chưa thanh toán)"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                              >
                                <RotateCcw size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(r)}
                              title="Sửa phiếu"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(r)}
                              title="Xóa phiếu"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* DEBT / RECORD DETAIL MODAL (Per-person / Per-item payment checklist) */}
      {detailDebt && (() => {
        const { paid, remaining, total, items } = getPaidAndRemaining(detailDebt);
        const dLeft = daysUntil(detailDebt.dueDate);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
                <div>
                  <h2 className="text-base font-bold">{detailDebt.title}</h2>
                  <p className="text-xs text-slate-400">
                    {detailDebt.category} {detailDebt.code ? `• ${detailDebt.code}` : ""}
                    {detailDebt.dueDate ? ` • Hạn thanh toán: ${detailDebt.dueDate.slice(0, 10)}` : ""}
                  </p>
                </div>
                <button type="button" onClick={() => setDetailDebtId(null)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Summary Strip */}
                <div className="grid grid-cols-3 gap-3 rounded-xl border bg-slate-50 p-4 text-center">
                  <div>
                    <div className="text-[11px] text-slate-500">Tổng số tiền</div>
                    <div className="text-base font-bold text-slate-900">{formatVnd(total)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Đã thanh toán</div>
                    <div className="text-base font-bold text-emerald-600">{formatVnd(paid)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Còn lại phải trả</div>
                    <div className="text-base font-bold text-[#C8102E]">{formatVnd(remaining)}</div>
                  </div>
                </div>

                {detailDebt.dueDate && remaining > 0 && dLeft !== null && (
                  <div className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${dLeft < 0 ? "border-red-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                    <AlertTriangle size={15} />
                    {dLeft < 0
                      ? `Khoản này đã quá hạn thanh toán ${Math.abs(dLeft)} ngày!`
                      : dLeft === 0
                      ? "Hôm nay là hạn thanh toán!"
                      : `Còn ${dLeft} ngày nữa đến hạn thanh toán (${detailDebt.dueDate.slice(0, 10)}).`}
                  </div>
                )}

                {/* Per-person / Per-item Breakdown */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Chi tiết từng người / hạng mục ({items.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const target = detailDebt;
                        setDetailDebtId(null);
                        openEditModal(target);
                      }}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      + Sửa danh sách / số tiền
                    </button>
                  </div>

                  {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-8 text-center text-xs text-slate-400">
                      Khoản này chưa chia chi tiết từng người/hạng mục. Bấm <b>&ldquo;Sửa danh sách / số tiền&rdquo;</b> để thêm chi tiết.
                    </div>
                  ) : (
                    <div className="divide-y rounded-xl border bg-white overflow-hidden">
                      {items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70">
                          <div className="min-w-0">
                            <div className={`text-sm font-semibold ${item.paid ? "line-through text-slate-400" : "text-slate-900"}`}>
                              {item.label}
                            </div>
                            {item.sublabel && <div className="text-[11px] text-slate-500">{item.sublabel}</div>}
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className={`text-sm font-bold ${item.paid ? "text-emerald-600" : "text-slate-900"}`}>
                              {formatVnd(item.amountVnd)}
                            </span>
                            <button
                              type="button"
                              disabled={togglingItemId === item.id}
                              onClick={() => handleToggleItemPaid(detailDebt.id, item.id)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                item.paid
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-[#C8102E] text-white hover:bg-[#a60d26]"
                              }`}
                            >
                              <CheckCircle2 size={13} />
                              {item.paid ? "Đã trả" : "Trả ngay"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {detailDebt.notes && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                    {extractPaymentMethod(detailDebt.notes) && (
                      <div>
                        <b>Phương thức thanh toán:</b>{" "}
                        <span className="font-semibold text-blue-700">{extractPaymentMethod(detailDebt.notes)?.raw}</span>
                      </div>
                    )}
                    {stripPaymentMethod(detailDebt.notes) && (
                      <div>
                        <b>Ghi chú:</b> {stripPaymentMethod(detailDebt.notes)}
                      </div>
                    )}
                  </div>
                )}

                {getSourceLink(detailDebt) && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <span className="text-xs font-medium text-slate-600">
                      Phiếu này được liên kết từ hồ sơ / hợp đồng gốc:
                    </span>
                    <Link
                      href={getSourceLink(detailDebt)!.href}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a60d26]"
                    >
                      {getSourceLink(detailDebt)!.label} <ExternalLink size={13} />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <h2 className="text-base font-bold">
                {form.id ? "Cập nhật phiếu tài chính" : form.type === "THU" ? "Ghi nhận khoản Thu / Công nợ" : "Ghi nhận khoản Chi / Nợ phải trả"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Loại phiếu</label>
                  <select
                    value={form.type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setForm((p) => ({
                        ...p,
                        type: nextType,
                        category: nextType === "THU" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    <option value="THU">THU (Doanh thu / Tạm ứng)</option>
                    <option value="CHI">CHI (Chi phí / Nợ phải trả)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã phiếu</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="PT-2611-001"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phân loại</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nội dung khoản thu / chi / nợ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="VD: Nợ vay ngân hàng Vietcombank T12 / Trả lương tháng 12"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tổng số tiền (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      required={form.items.length === 0}
                      value={formatVndInput(form.amountVnd)}
                      onChange={(e) => setForm((p) => ({ ...p, amountVnd: parseVndInput(e.target.value) }))}
                      placeholder="VD: 1.500.000 (tự cộng nếu có chi tiết)"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 pr-8 text-sm font-semibold outline-none focus:border-[#C8102E]"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                      đ
                    </span>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái thanh toán</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày ghi nhận</label>
                  <input
                    type="date"
                    value={form.recordDate}
                    onChange={(e) => setForm((p) => ({ ...p, recordDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Hạn thanh toán / Phát lương</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Gắn với Hợp đồng</label>
                  <select
                    value={form.contractId}
                    onChange={(e) => setForm((p) => ({ ...p, contractId: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    <option value="">— Không gắn hợp đồng —</option>
                    {contractOptions.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.contractCode ? `[${ct.contractCode}] ` : ""}{ct.customer?.companyName} - {ct.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Per-person / Per-item Breakdown Editor */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Chi tiết từng người / từng hạng mục (tùy chọn)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Dùng để chia rõ từng nhân viên bao nhiêu tiền hoặc từng đợt thanh toán
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        items: [
                          ...p.items,
                          { id: `item-${Date.now()}`, label: "", sublabel: "", amountVnd: 0, paid: false },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus size={12} /> Thêm dòng
                  </button>
                </div>

                {form.items.map((it, idx) => (
                  <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={it.label}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          items: p.items.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                        }))
                      }
                      placeholder="Tên người / hạng mục"
                      className="col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                    />
                    <input
                      type="text"
                      value={it.sublabel || ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          items: p.items.map((x, i) => (i === idx ? { ...x, sublabel: e.target.value } : x)),
                        }))
                      }
                      placeholder="Ghi chú / chức vụ"
                      className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={it.amountVnd ? formatVndInput(it.amountVnd) : ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          items: p.items.map((x, i) =>
                            i === idx ? { ...x, amountVnd: Number(parseVndInput(e.target.value)) || 0 } : x
                          ),
                        }))
                      }
                      placeholder="Số tiền VNĐ"
                      className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#C8102E]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          items: p.items.filter((_, i) => i !== idx),
                        }))
                      }
                      className="col-span-1 flex justify-center text-slate-400 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phương thức thanh toán</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    <option value="">-- Chưa chọn --</option>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngân hàng / Tài khoản / 4 số thẻ</label>
                  <input
                    type="text"
                    value={form.paymentAccount}
                    onChange={(e) => setForm((p) => ({ ...p, paymentAccount: e.target.value }))}
                    placeholder="VD: VCB • 012345 hoặc BIDV • 4070"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ghi chú / Số hóa đơn VAT</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Số hóa đơn, ngân hàng nhận, người duyệt chi..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60">
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Lưu phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT / VIETQR MODAL */}
      {payRecord && (() => {
        const cleanAcc = payAccount.replace(/\s+/g, "");
        const payAmount = Math.max(0, Math.round(payRecord.amountVnd));
        const transferNote = (payRecord.code ? `${payRecord.code} ` : "") + payRecord.title;
        const qrUrl =
          cleanAcc.length >= 6
            ? `https://img.vietqr.io/image/${payBank}-${encodeURIComponent(cleanAcc)}-compact2.png?amount=${payAmount}&addInfo=${encodeURIComponent(
                transferNote.slice(0, 60)
              )}${payAccountName.trim() ? `&accountName=${encodeURIComponent(payAccountName.trim())}` : ""}`
            : null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                    <CreditCard size={17} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold truncate">Thanh toán khoản chi</h2>
                    <p className="text-[11px] text-slate-400 truncate">
                      {payRecord.code ? `${payRecord.code} • ` : ""}{payRecord.category}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPayRecord(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Payment Summary */}
                <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4">
                  <div className="text-xs font-medium text-slate-500">Nội dung thanh toán</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-900 leading-snug">{payRecord.title}</div>
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 border-t border-rose-100 pt-2">
                    <span className="text-xs text-slate-500">
                      {payRecord.dueDate ? `Hạn TT: ${formatVnDate(payRecord.dueDate)}` : `Ngày phiếu: ${formatVnDate(payRecord.recordDate)}`}
                    </span>
                    <span className="text-lg font-extrabold text-[#C8102E]">
                      {formatVnd(payRecord.amountVnd)}
                    </span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Chọn phương thức thanh toán
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: "Chuyển khoản ngân hàng", label: "Chuyển khoản", icon: <Landmark size={14} /> },
                      { key: "Tiền mặt", label: "Tiền mặt", icon: <Banknote size={14} /> },
                      { key: "Thẻ tín dụng / Ghi nợ", label: "Thẻ NH / Tín dụng", icon: <CreditCard size={14} /> },
                      { key: "Ví điện tử / Khác", label: "Ví điện tử / Khác", icon: <Smartphone size={14} /> },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setPayMethod(opt.key)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                          payMethod === opt.key
                            ? "border-[#C8102E] bg-rose-50 text-[#C8102E] shadow-2xs"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {opt.icon}
                        <span className="truncate">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* VietQR / Account Helper depending on Payment Method */}
                {payMethod === "Chuyển khoản ngân hàng" && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Tạo mã VietQR chuyển khoản nhanh (tuỳ chọn)
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Ngân hàng thụ hưởng</label>
                      <select
                        value={payBank}
                        onChange={(e) => setPayBank(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium outline-none focus:border-[#C8102E]"
                      >
                        <option value="VCB">Vietcombank (VCB)</option>
                        <option value="TCB">Techcombank (TCB)</option>
                        <option value="MB">MB Bank (MB)</option>
                        <option value="ACB">ACB</option>
                        <option value="BIDV">BIDV</option>
                        <option value="ICB">VietinBank (ICB)</option>
                        <option value="VPB">VPBank (VPB)</option>
                        <option value="TPB">TPBank (TPB)</option>
                        <option value="STB">Sacombank (STB)</option>
                        <option value="OCB">OCB</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Số tài khoản nhận</label>
                      <input
                        type="text"
                        value={payAccount}
                        onChange={(e) => setPayAccount(e.target.value)}
                        placeholder="VD: 0123456789"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono outline-none focus:border-[#C8102E]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Tên chủ tài khoản (không bắt buộc)</label>
                    <input
                      type="text"
                      value={payAccountName}
                      onChange={(e) => setPayAccountName(e.target.value)}
                      placeholder="VD: CONG TY VIETTEL IDC"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#C8102E]"
                    />
                  </div>

                  {qrUrl ? (
                    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 text-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrUrl}
                        alt="VietQR"
                        className="max-h-64 w-auto rounded-lg object-contain"
                      />
                      <p className="mt-2 text-[11px] text-slate-500">
                        Mở app ngân hàng quét mã VietQR — số tiền <strong>{formatVnd(payRecord.amountVnd)}</strong> và nội dung chuyển khoản đã điền sẵn.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-3 text-center text-[11px] text-slate-500">
                      Nhập <strong>Số tài khoản nhận</strong> (từ 6 ký tự) để tự sinh mã <strong>VietQR</strong>, hoặc bấm <strong>Xác nhận Đã thanh toán</strong> bên dưới nếu đã chuyển khoản xong.
                    </div>
                  )}
                </div>
                )}

                {payMethod === "Thẻ tín dụng / Ghi nợ" && (
                  <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">Ngân hàng phát hành thẻ</label>
                      <input
                        type="text"
                        value={payBank}
                        onChange={(e) => setPayBank(e.target.value)}
                        placeholder="VD: BIDV, VCB, Techcombank..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#C8102E]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">4 số cuối thẻ / Tên thẻ</label>
                      <input
                        type="text"
                        value={payAccount}
                        onChange={(e) => setPayAccount(e.target.value)}
                        placeholder="VD: Cashback 360 • 4070"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#C8102E]"
                      />
                    </div>
                  </div>
                )}

                {payMethod === "Ví điện tử / Khác" && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Chi tiết ví / Nguồn chi</label>
                    <input
                      type="text"
                      value={payAccount}
                      onChange={(e) => setPayAccount(e.target.value)}
                      placeholder="VD: MoMo, ZaloPay, VNPay..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-[#C8102E]"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setPayRecord(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={payingConfirm}
                  onClick={async () => {
                    setPayingConfirm(true);
                    try {
                      const acctDetail =
                        payMethod === "Chuyển khoản ngân hàng"
                          ? `${payBank}${cleanAcc ? ` • ${cleanAcc}` : ""}`
                          : payMethod === "Thẻ tín dụng / Ghi nợ"
                          ? `${payBank}${payAccount.trim() ? ` • ${payAccount.trim()}` : ""}`
                          : payMethod === "Ví điện tử / Khác"
                          ? payAccount.trim()
                          : "";
                      const pmTag = buildPaymentTag(payMethod, acctDetail);
                      await handleMarkPaid(payRecord, pmTag);
                      setPayRecord(null);
                    } finally {
                      setPayingConfirm(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {payingConfirm ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Xác nhận Đã thanh toán
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CUSTOM IN-APP CONFIRMATION MODAL (No browser default confirm()) */}
      {confirmAction && (() => {
        const isDelete = confirmAction.type === "delete";
        const r = confirmAction.record;
        const nextStatus = r.type === "CHI" ? "Chờ chi" : "Công nợ (Chờ thu)";
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200/80">
              <div className="p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isDelete ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    {isDelete ? <Trash2 size={20} /> : <RotateCcw size={20} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900">
                      {isDelete ? "Xác nhận xóa phiếu tài chính" : "Hoàn tác trạng thái thanh toán"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {isDelete
                        ? "Bạn có chắc chắn muốn xóa vĩnh viễn phiếu này khỏi hệ thống?"
                        : `Chuyển phiếu này từ "Đã thanh toán" về lại "${nextStatus}" để chỉnh sửa hoặc thanh toán lại?`}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                  <div className="font-bold text-slate-900 leading-snug">{r.title}</div>
                  <div className="mt-1 flex items-center justify-between text-slate-500">
                    <span className="font-mono">{r.code || r.category}</span>
                    <span className={`font-extrabold ${r.type === "THU" ? "text-emerald-600" : "text-rose-600"}`}>
                      {r.type === "THU" ? "+" : "-"}
                      {formatVnd(r.amountVnd)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3">
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={() => setConfirmAction(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={async () => {
                    setConfirmBusy(true);
                    try {
                      if (isDelete) {
                        await executeDelete(r);
                      } else {
                        await executeRevertPaid(r);
                      }
                      setConfirmAction(null);
                    } finally {
                      setConfirmBusy(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
                    isDelete ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"
                  }`}
                >
                  {confirmBusy && <Loader2 size={13} className="animate-spin" />}
                  {isDelete ? "Xóa phiếu" : "Xác nhận hoàn tác"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function KpiCard({
  icon,
  bg,
  label,
  value,
  valueClass,
  sub,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: string;
  valueClass?: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-slate-500 truncate">{label}</div>
        <div className={`text-lg font-bold leading-tight truncate ${valueClass || "text-slate-900"}`}>{value}</div>
        <div className="mt-0.5 text-[10px] text-slate-400 truncate">{sub}</div>
      </div>
    </div>
  );
}
