"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Building2,
  FileText,
  CalendarClock,
  AlertTriangle,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  Wrench,
  Loader2,
  UserCheck,
  Handshake,
  Send,
  CheckSquare,
  Square,
} from "lucide-react";
import {
  parseCustomerNotes,
  serializeCustomerNotes,
  type CrmEmailLog,
  type CrmExtraContact,
} from "@/lib/crm-meta";
import CrmEmailModal from "./CrmEmailModal";
import { getEmailCooldownStatus } from "@/lib/crm-email-template";

export interface CustomerDTO {
  id: number;
  code: string | null;
  companyName: string;
  industry: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxCode: string | null;
  notes: string | null;
  contractCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContractDTO {
  id: number;
  contractCode: string | null;
  customerId: number;
  customer: { id: number; companyName: string; code: string | null };
  title: string;
  serviceType: string;
  valueVnd: number;
  startDate: string | null;
  endDate: string | null;
  maintenanceCycle: string | null;
  nextMaintenanceDate: string | null;
  assignedStaff: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StaffOption {
  id: number;
  fullName: string;
  roleVi: string;
}

const INDUSTRIES = [
  "Cảng biển & Logistics",
  "Nhà máy F&B",
  "Công nghiệp nặng",
  "Kho bãi & Chuỗi lạnh",
  "Khác",
];

const SERVICE_TYPES = [
  "Bảo trì định kỳ (AMC)",
  "Sửa chữa sự cố",
  "Thiết kế & Lắp đặt",
  "Cung cấp phụ tùng",
];

const CYCLES = ["Hàng tháng", "Hàng quý", "6 tháng", "Hàng năm", "Theo dự án"];
const CONTRACT_STATUSES = ["Đang hiệu lực", "Sắp hết hạn", "Đã hoàn thành", "Tạm dừng"];

function formatVnd(amount: number) {
  if (!amount) return "0 đ";
  return new Intl.NumberFormat("vi-VN").format(amount) + " đ";
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return null;
  return Math.ceil((d - Date.now()) / (24 * 60 * 60 * 1000));
}

function getCustomerCompleteness(c: CustomerDTO) {
  const missing: string[] = [];
  if (!c.contactPerson?.trim()) missing.push("Người LH");
  if (!c.phone?.trim()) missing.push("SĐT");
  if (!c.email?.trim()) missing.push("Email");
  if (!c.address?.trim()) missing.push("Địa chỉ");
  return {
    isComplete: missing.length === 0,
    missing,
  };
}

function renderTextWithLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s•,]+)/g);
  return parts.map((part, idx) =>
    /^https?:\/\//i.test(part) ? (
      <a
        key={idx}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="font-semibold text-sky-600 underline decoration-sky-300 underline-offset-2 hover:text-[#C8102E]"
      >
        {part}
      </a>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

const EMPTY_CUSTOMER = {
  id: undefined as number | undefined,
  code: "",
  companyName: "",
  industry: "Cảng biển & Logistics",
  customIndustry: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  taxCode: "",
  notes: "",
  pastCoopCount: 0,
  coopNote: "",
  emailLogs: [] as CrmEmailLog[],
  extraContacts: [] as CrmExtraContact[],
};

const EMPTY_CONTRACT = {
  id: undefined as number | undefined,
  contractCode: "",
  customerId: 0,
  title: "",
  serviceType: "Bảo trì định kỳ (AMC)",
  valueVnd: "",
  startDate: "",
  endDate: "",
  maintenanceCycle: "Hàng quý",
  nextMaintenanceDate: "",
  assignedStaff: "",
  status: "Đang hiệu lực",
  notes: "",
};

export default function CrmManagerClient({
  initialCustomers,
  initialContracts,
  staffOptions,
}: {
  initialCustomers: CustomerDTO[];
  initialContracts: ContractDTO[];
  staffOptions: StaffOption[];
}) {
  const router = useRouter();
  const [customers, setCustomers] = useState<CustomerDTO[]>(initialCustomers);
  const [contracts, setContracts] = useState<ContractDTO[]>(initialContracts);

  useEffect(() => setCustomers(initialCustomers), [initialCustomers]);
  useEffect(() => setContracts(initialContracts), [initialContracts]);

  const [activeTab, setActiveTab] = useState<"contracts" | "customers">("contracts");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [infoFilter, setInfoFilter] = useState<"all" | "complete" | "incomplete">("all");
  const [emailCooldownFilter, setEmailCooldownFilter] = useState<"all" | "eligible" | "cooldown">("all");

  // Customer modal
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [custForm, setCustForm] = useState(EMPTY_CUSTOMER);
  const [savingCust, setSavingCust] = useState(false);

  // Contract modal
  const [ctModalOpen, setCtModalOpen] = useState(false);
  const [ctForm, setCtForm] = useState(EMPTY_CONTRACT);
  const [savingCt, setSavingCt] = useState(false);

  // Email outreach modal
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailInitialIds, setEmailInitialIds] = useState<number[]>([]);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<number[]>([]);

  const toggleSelectCustomer = (id: number) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectFilteredCustomers = () => {
    const ids = filteredCustomers
      .filter((c) => c.email && c.email.includes("@"))
      .map((c) => c.id);
    setSelectedCustomerIds(ids);
  };

  const selectRegionCustomers = (prefix: string) => {
    const ids = customers
      .filter((c) => (c.code || "").toUpperCase().startsWith(prefix) && c.email && c.email.includes("@"))
      .map((c) => c.id);
    setSelectedCustomerIds(ids);
    if (ids.length === 0) toast.error("Không có khách hàng nào có Email trong khu vực này!");
  };

  const openEmailModal = (customerIds?: number[]) => {
    if (customerIds && customerIds.length > 0) {
      setEmailInitialIds(customerIds);
    } else if (selectedCustomerIds.length > 0) {
      setEmailInitialIds(selectedCustomerIds);
    } else {
      const idsWithEmail = filteredCustomers
        .filter((c) => c.email && c.email.includes("@"))
        .map((c) => c.id);
      setEmailInitialIds(idsWithEmail.length > 0 ? idsWithEmail : customers.slice(0, 1).map((c) => c.id));
    }
    setEmailModalOpen(true);
  };

  // KPI calculations
  const stats = useMemo(() => {
    const activeContracts = contracts.filter((c) => c.status === "Đang hiệu lực");
    const totalActiveValue = activeContracts.reduce((sum, c) => sum + (c.valueVnd || 0), 0);
    const expiringSoon = contracts.filter((c) => {
      if (c.status === "Đã hoàn thành" || c.status === "Tạm dừng") return false;
      const d = daysUntil(c.endDate);
      return d !== null && d <= 45;
    }).length;
    const maintenanceDue = contracts.filter((c) => {
      if (c.status === "Đã hoàn thành" || c.status === "Tạm dừng") return false;
      const d = daysUntil(c.nextMaintenanceDate);
      return d !== null && d <= 14;
    }).length;
    return {
      customerCount: customers.length,
      activeCount: activeContracts.length,
      totalActiveValue,
      expiringSoon,
      maintenanceDue,
    };
  }, [customers, contracts]);

  // Filtered lists
  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((ct) => {
      if (statusFilter === "expiring") {
        const d = daysUntil(ct.endDate);
        if (d === null || d > 45 || ct.status === "Đã hoàn thành") return false;
      } else if (statusFilter === "maintenance") {
        const d = daysUntil(ct.nextMaintenanceDate);
        if (d === null || d > 14 || ct.status === "Đã hoàn thành") return false;
      } else if (statusFilter !== "all" && ct.status !== statusFilter) {
        return false;
      }

      if (q) {
        const hay = [
          ct.contractCode,
          ct.title,
          ct.customer?.companyName,
          ct.serviceType,
          ct.assignedStaff,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contracts, search, statusFilter]);

  const infoStats = useMemo(() => {
    let complete = 0;
    let incomplete = 0;
    for (const c of customers) {
      if (getCustomerCompleteness(c).isComplete) complete += 1;
      else incomplete += 1;
    }
    return { complete, incomplete };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (industryFilter !== "all" && c.industry !== industryFilter) return false;
      if (infoFilter !== "all") {
        const { isComplete } = getCustomerCompleteness(c);
        if (infoFilter === "complete" && !isComplete) return false;
        if (infoFilter === "incomplete" && isComplete) return false;
      }
      if (emailCooldownFilter !== "all") {
        const parsed = parseCustomerNotes(c.notes);
        const cd = getEmailCooldownStatus(parsed.meta.emailLogs);
        if (emailCooldownFilter === "eligible" && cd.status === "cooldown") return false;
        if (emailCooldownFilter === "cooldown" && cd.status !== "cooldown") return false;
      }
      if (q) {
        const parsed = parseCustomerNotes(c.notes);
        const extraHay = (parsed.meta.extraContacts || [])
          .flatMap((ec) => [ec.name, ec.phone, ec.email])
          .filter(Boolean);
        const hay = [c.code, c.companyName, c.contactPerson, c.phone, c.email, c.address, ...extraHay]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, search, industryFilter, infoFilter, emailCooldownFilter]);

  const allIndustryOptions = useMemo(() => {
    const set = new Set<string>(INDUSTRIES.filter((i) => i !== "Khác"));
    customers.forEach((c) => {
      if (c.industry && c.industry !== "Khác") set.add(c.industry);
    });
    return Array.from(set);
  }, [customers]);

  // Handlers: Customer
  const openNewCustomer = () => {
    const nextCode = `KH-${String(customers.length + 1).padStart(3, "0")}`;
    setCustForm({ ...EMPTY_CUSTOMER, code: nextCode });
    setCustModalOpen(true);
  };

  const openEditCustomer = (c: CustomerDTO) => {
    const isPreset = INDUSTRIES.includes(c.industry) && c.industry !== "Khác";
    const parsed = parseCustomerNotes(c.notes);
    setCustForm({
      id: c.id,
      code: c.code || "",
      companyName: c.companyName,
      industry: isPreset ? c.industry : "Khác",
      customIndustry: isPreset ? "" : (c.industry === "Khác" ? "" : c.industry),
      contactPerson: c.contactPerson || "",
      phone: c.phone || "",
      email: c.email || "",
      address: c.address || "",
      taxCode: c.taxCode || "",
      notes: parsed.cleanNotes,
      pastCoopCount: parsed.meta.pastCoopCount,
      coopNote: parsed.meta.coopNote,
      emailLogs: parsed.meta.emailLogs,
      extraContacts: parsed.meta.extraContacts || [],
    });
    setCustModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalIndustry =
      custForm.industry === "Khác"
        ? (custForm.customIndustry.trim() || "Khác")
        : custForm.industry;

    const encodedNotes = serializeCustomerNotes(custForm.notes, {
      pastCoopCount: Number(custForm.pastCoopCount) || 0,
      coopNote: custForm.coopNote || "",
      emailLogs: custForm.emailLogs || [],
      extraContacts: custForm.extraContacts || [],
    });

    setSavingCust(true);
    try {
      const res = await fetch("/api/admin/crm/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: custForm.id,
          code: custForm.code,
          companyName: custForm.companyName,
          industry: finalIndustry,
          contactPerson: custForm.contactPerson,
          phone: custForm.phone,
          email: custForm.email,
          address: custForm.address,
          taxCode: custForm.taxCode,
          notes: encodedNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu khách hàng!");
        return;
      }
      if (custForm.id) {
        setCustomers((prev) => prev.map((c) => (c.id === data.customer.id ? { ...c, ...data.customer } : c)));
      } else {
        setCustomers((prev) => [{ ...data.customer, contractCount: 0 }, ...prev]);
      }
      toast.success(custForm.id ? "Đã cập nhật khách hàng!" : "Đã thêm khách hàng mới!");
      setCustModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSavingCust(false);
    }
  };

  const handleDeleteCustomer = async (c: CustomerDTO) => {
    if (!confirm(`Xóa khách hàng "${c.companyName}" và toàn bộ hợp đồng liên quan?`)) return;
    try {
      const res = await fetch(`/api/admin/crm/customers?id=${c.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể xóa khách hàng!");
        return;
      }
      setCustomers((prev) => prev.filter((item) => item.id !== c.id));
      setContracts((prev) => prev.filter((ct) => ct.customerId !== c.id));
      toast.success("Đã xóa khách hàng!");
      router.refresh();
    } catch {
      toast.error("Lỗi khi xóa khách hàng!");
    }
  };

  // Handlers: Contract
  const openNewContract = (preselectedCustomerId?: number) => {
    if (customers.length === 0) {
      toast.error("Vui lòng thêm ít nhất 1 Khách hàng trước khi tạo hợp đồng!");
      openNewCustomer();
      return;
    }
    const year = new Date().getFullYear();
    const nextCode = `HD-${year}-${String(contracts.length + 1).padStart(2, "0")}`;
    setCtForm({
      ...EMPTY_CONTRACT,
      contractCode: nextCode,
      customerId: preselectedCustomerId || customers[0].id,
      assignedStaff: staffOptions[0]?.fullName || "",
    });
    setCtModalOpen(true);
  };

  const openEditContract = (ct: ContractDTO) => {
    setCtForm({
      id: ct.id,
      contractCode: ct.contractCode || "",
      customerId: ct.customerId,
      title: ct.title,
      serviceType: ct.serviceType,
      valueVnd: ct.valueVnd ? String(ct.valueVnd) : "",
      startDate: ct.startDate ? ct.startDate.slice(0, 10) : "",
      endDate: ct.endDate ? ct.endDate.slice(0, 10) : "",
      maintenanceCycle: ct.maintenanceCycle || "Hàng quý",
      nextMaintenanceDate: ct.nextMaintenanceDate ? ct.nextMaintenanceDate.slice(0, 10) : "",
      assignedStaff: ct.assignedStaff || "",
      status: ct.status,
      notes: ct.notes || "",
    });
    setCtModalOpen(true);
  };

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCt(true);
    try {
      const res = await fetch("/api/admin/crm/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...ctForm,
          valueVnd: Number(String(ctForm.valueVnd).replace(/[^\d.]/g, "")) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu hợp đồng!");
        return;
      }
      if (ctForm.id) {
        setContracts((prev) => prev.map((ct) => (ct.id === data.contract.id ? data.contract : ct)));
      } else {
        setContracts((prev) => [data.contract, ...prev]);
      }
      toast.success(ctForm.id ? "Đã cập nhật hợp đồng!" : "Đã tạo hợp đồng mới!");
      setCtModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSavingCt(false);
    }
  };

  const handleDeleteContract = async (ct: ContractDTO) => {
    if (!confirm(`Xóa hợp đồng "${ct.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/crm/contracts?id=${ct.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể xóa hợp đồng!");
        return;
      }
      setContracts((prev) => prev.filter((item) => item.id !== ct.id));
      toast.success("Đã xóa hợp đồng!");
      router.refresh();
    } catch {
      toast.error("Lỗi khi xóa hợp đồng!");
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          icon={<Building2 className="text-blue-600" size={18} />}
          bg="bg-blue-50"
          label="Khách hàng doanh nghiệp"
          value={String(stats.customerCount)}
          sub="Cảng biển, F&B, Công nghiệp"
        />
        <KpiCard
          icon={<FileText className="text-emerald-600" size={18} />}
          bg="bg-emerald-50"
          label="Hợp đồng hiệu lực"
          value={String(stats.activeCount)}
          sub={`Tổng: ${formatVnd(stats.totalActiveValue)}`}
        />
        <KpiCard
          icon={<CalendarClock className={stats.maintenanceDue > 0 ? "text-indigo-600" : "text-slate-400"} size={18} />}
          bg={stats.maintenanceDue > 0 ? "bg-indigo-50" : "bg-slate-100"}
          label="Lịch bảo trì (≤ 14 ngày)"
          value={String(stats.maintenanceDue)}
          sub="Cần chuẩn bị đội kỹ sư"
        />
        <KpiCard
          icon={<AlertTriangle className={stats.expiringSoon > 0 ? "text-amber-600" : "text-slate-400"} size={18} />}
          bg={stats.expiringSoon > 0 ? "bg-amber-50" : "bg-slate-100"}
          label="Sắp hết hạn (≤ 45 ngày)"
          value={String(stats.expiringSoon)}
          sub="Chủ động liên hệ gia hạn"
        />
      </div>

      {/* Tabs + Toolbar */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        {/* Row 1: Tabs left, Action buttons right */}
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-xs font-semibold sm:inline-flex">
            <button
              type="button"
              onClick={() => setActiveTab("contracts")}
              className={`rounded-md px-3 py-1.5 text-center transition-colors ${
                activeTab === "contracts" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Hợp đồng &amp; Bảo trì ({contracts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("customers")}
              className={`rounded-md px-3 py-1.5 text-center transition-colors ${
                activeTab === "customers" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Khách hàng ({customers.length})
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
            <Link
              href="/admin/trash?tab=CRM_CONTRACT"
              title="Xem hợp đồng CRM đã xóa trong 30 ngày"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-600 whitespace-nowrap"
            >
              <Trash2 size={13} /> Thùng rác
            </Link>
            <button
              type="button"
              onClick={() => openEmailModal()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 whitespace-nowrap"
            >
              <Send size={13} /> Gửi Email CSKH
            </button>
            <button
              type="button"
              onClick={openNewCustomer}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus size={14} /> Thêm khách hàng
            </button>
            <button
              type="button"
              onClick={() => openNewContract()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
            >
              <Plus size={14} /> Tạo hợp đồng
            </button>
          </div>
        </div>

        {/* Row 2: Full-width Search + Filters */}
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={activeTab === "contracts" ? "Tìm mã HĐ, khách hàng..." : "Tìm tên công ty, SĐT, email, người liên hệ..."}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#C8102E] focus:bg-white"
            />
          </div>

          {activeTab === "contracts" ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E] sm:w-auto sm:shrink-0"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="maintenance">Lịch bảo trì sắp tới (≤14 ngày)</option>
              <option value="expiring">Sắp hết hạn (≤45 ngày)</option>
              {CONTRACT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
              <select
                value={industryFilter}
                onChange={(e) => setIndustryFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E] sm:w-auto"
              >
                <option value="all">Tất cả ngành</option>
                {allIndustryOptions.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
              <select
                value={infoFilter}
                onChange={(e) => setInfoFilter(e.target.value as "all" | "complete" | "incomplete")}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#C8102E] sm:w-auto ${
                  infoFilter === "complete"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : infoFilter === "incomplete"
                    ? "border-amber-300 bg-amber-50 text-amber-700"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                <option value="all">Hồ sơ: Tất cả ({customers.length})</option>
                <option value="complete">✓ Đã đủ thông tin ({infoStats.complete})</option>
                <option value="incomplete">⚠ Chưa đủ thông tin ({infoStats.incomplete})</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: CONTRACTS (MOBILE/IPAD CARDS + DESKTOP TABLE) */}
      {activeTab === "contracts" && (
        <div className="space-y-3">
          {/* Mobile & iPad Card View */}
          <div className="space-y-3 lg:hidden">
            {filteredContracts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
                Chưa có hợp đồng nào. Bấm <b>&ldquo;Tạo hợp đồng&rdquo;</b> để bắt đầu theo dõi lịch bảo trì &amp; doanh thu!
              </div>
            ) : (
              filteredContracts.map((ct) => {
                const maintDays = daysUntil(ct.nextMaintenanceDate);
                const endDays = daysUntil(ct.endDate);
                const fmtDate = (s: string | null) => {
                  if (!s) return "—";
                  const p = s.slice(0, 10).split("-");
                  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : s.slice(0, 10);
                };
                return (
                  <div key={ct.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ct.contractCode && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                              {ct.contractCode}
                            </span>
                          )}
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            {ct.serviceType}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-bold text-slate-900 leading-snug">{ct.title}</div>
                        <div className="text-xs text-slate-600 font-medium">{ct.customer?.companyName}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          ct.status === "Đang hiệu lực"
                            ? "bg-emerald-50 text-emerald-700"
                            : ct.status === "Sắp hết hạn"
                            ? "bg-amber-50 text-amber-700"
                            : ct.status === "Đã hoàn thành"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {ct.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5 text-slate-600">
                        {ct.nextMaintenanceDate && (
                          <div className="flex items-center gap-1">
                            <Wrench size={12} className="text-indigo-500" />
                            <span>
                              Bảo trì: <strong>{fmtDate(ct.nextMaintenanceDate)}</strong>
                              {maintDays !== null && maintDays <= 14 ? (
                                <span className={maintDays < 0 ? " text-red-600 font-semibold" : " text-amber-600 font-semibold"}>
                                  {maintDays < 0 ? ` (Quá ${Math.abs(maintDays)}d)` : ` (Còn ${maintDays}d)`}
                                </span>
                              ) : null}
                            </span>
                          </div>
                        )}
                        {ct.endDate && (
                          <div>
                            Hạn HĐ: <strong>{fmtDate(ct.endDate)}</strong>
                            {endDays !== null && endDays <= 45 && ct.status !== "Đã hoàn thành" && (
                              <span className={endDays < 0 ? " text-red-600 font-semibold" : " text-amber-600 font-semibold"}>
                                {endDays < 0 ? ` (Hết ${Math.abs(endDays)}d)` : ` (Còn ${endDays}d)`}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="text-sm font-extrabold text-emerald-600">
                        +{formatVnd(ct.valueVnd)}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => openEditContract(ct)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil size={13} /> Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteContract(ct)}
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

          {/* Desktop Contracts Table */}
          <div className="hidden lg:block overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Hợp đồng &amp; Khách hàng</th>
                  <th className="px-4 py-3 whitespace-nowrap">Gói dịch vụ &amp; Giá trị</th>
                  <th className="px-4 py-3 whitespace-nowrap">Lịch bảo trì kế tiếp</th>
                  <th className="px-4 py-3 whitespace-nowrap">Hạn hợp đồng</th>
                  <th className="px-3 py-3 text-center whitespace-nowrap">Trạng thái</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                      Chưa có hợp đồng nào. Bấm <b>&ldquo;Tạo hợp đồng&rdquo;</b> để bắt đầu theo dõi lịch bảo trì định kỳ!
                    </td>
                  </tr>
                ) : (
                  filteredContracts.map((ct) => {
                    const maintDays = daysUntil(ct.nextMaintenanceDate);
                    const endDays = daysUntil(ct.endDate);

                    return (
                      <tr key={ct.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{ct.title}</span>
                            {ct.contractCode && (
                              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                                {ct.contractCode}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">{ct.customer?.companyName}</span>
                            {ct.assignedStaff && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                • <UserCheck size={11} /> {ct.assignedStaff}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="text-xs font-semibold text-slate-800">{ct.serviceType}</div>
                          <div className="mt-0.5 text-xs font-bold text-[#C8102E]">{formatVnd(ct.valueVnd)}</div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          {ct.nextMaintenanceDate ? (
                            <div>
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                                <Wrench size={12} className="text-indigo-500" />
                                {ct.nextMaintenanceDate.slice(0, 10)}
                              </div>
                              <div className="mt-0.5 text-[11px]">
                                {maintDays !== null && maintDays < 0 ? (
                                  <span className="font-semibold text-red-600">Quá hạn {Math.abs(maintDays)} ngày</span>
                                ) : maintDays !== null && maintDays <= 14 ? (
                                  <span className="font-semibold text-amber-600">Còn {maintDays} ngày</span>
                                ) : (
                                  <span className="text-slate-400">{ct.maintenanceCycle || "Định kỳ"}</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          {ct.endDate ? (
                            <div>
                              <div className="text-xs font-medium text-slate-700">{ct.endDate.slice(0, 10)}</div>
                              {endDays !== null && endDays <= 45 && ct.status !== "Đã hoàn thành" && (
                                <div className={`text-[11px] font-semibold ${endDays < 0 ? "text-red-600" : "text-amber-600"}`}>
                                  {endDays < 0 ? `Hết hạn ${Math.abs(endDays)} ngày` : `Còn ${endDays} ngày`}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              ct.status === "Đang hiệu lực"
                                ? "bg-emerald-50 text-emerald-700"
                                : ct.status === "Sắp hết hạn"
                                ? "bg-amber-50 text-amber-700"
                                : ct.status === "Đã hoàn thành"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {ct.status}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditContract(ct)}
                              title="Chỉnh sửa hợp đồng"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteContract(ct)}
                              title="Xóa hợp đồng"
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

      {/* TAB 2: CUSTOMERS (MOBILE/IPAD CARDS + DESKTOP TABLE) */}
      {activeTab === "customers" && (
        <div className="space-y-3">
          {/* Sticky Quick Bulk Selection & 1-Click Send All Bar */}
          <div className="sticky top-14 z-20 space-y-2 rounded-xl border border-sky-200 bg-sky-50/95 p-3 shadow-sm backdrop-blur-sm">
            {/* Row 1: Select All left, Primary Send CTA right */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={
                  selectedCustomerIds.length === filteredCustomers.filter((c) => c.email?.includes("@")).length &&
                  selectedCustomerIds.length > 0
                    ? () => setSelectedCustomerIds([])
                    : selectFilteredCustomers
                }
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 sm:w-auto"
              >
                {selectedCustomerIds.length > 0 ? <CheckSquare size={14} /> : <Square size={14} />}
                <span>
                  {selectedCustomerIds.length > 0
                    ? `Đang chọn ${selectedCustomerIds.length} khách (Bỏ chọn)`
                    : `Chọn tất cả (${filteredCustomers.filter((c) => c.email?.includes("@")).length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openEmailModal()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#a60d26] sm:w-auto"
              >
                <Send size={13} />
                <span>
                  {selectedCustomerIds.length > 0
                    ? `Gửi Email cho ${selectedCustomerIds.length} khách đã chọn`
                    : `Gửi Email toàn bộ (${filteredCustomers.filter((c) => c.email?.includes("@")).length} khách)`}
                </span>
              </button>
            </div>

            {/* Row 2: Industry pills left, Region pills right */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/70 pt-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-sky-700">Ngành:</span>
                <button
                  type="button"
                  onClick={() => {
                    setIndustryFilter("Cảng biển & Logistics");
                    const ids = customers
                      .filter((c) => c.industry === "Cảng biển & Logistics" && c.email?.includes("@"))
                      .map((c) => c.id);
                    setSelectedCustomerIds(ids);
                  }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                    industryFilter === "Cảng biển & Logistics"
                      ? "border-sky-600 bg-sky-600 text-white"
                      : "border-sky-200 bg-white text-slate-700 hover:border-sky-400"
                  }`}
                >
                  🚢 Cảng biển
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIndustryFilter("Nhà máy F&B");
                    const ids = customers
                      .filter((c) => c.industry === "Nhà máy F&B" && c.email?.includes("@"))
                      .map((c) => c.id);
                    setSelectedCustomerIds(ids);
                  }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                    industryFilter === "Nhà máy F&B"
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-sky-200 bg-white text-slate-700 hover:border-emerald-400"
                  }`}
                >
                  🏭 F&amp;B
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIndustryFilter("Công nghiệp nặng");
                    const ids = customers
                      .filter((c) => c.industry === "Công nghiệp nặng" && c.email?.includes("@"))
                      .map((c) => c.id);
                    setSelectedCustomerIds(ids);
                  }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                    industryFilter === "Công nghiệp nặng"
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-sky-200 bg-white text-slate-700 hover:border-amber-400"
                  }`}
                >
                  🏗️ Cầu trục
                </button>
                {industryFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => {
                      setIndustryFilter("all");
                      setSelectedCustomerIds([]);
                    }}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Tất cả
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-sky-700">Khu vực:</span>
                <button
                  type="button"
                  onClick={() => selectRegionCustomers("KH-MN")}
                  className="rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700"
                >
                  Miền Nam
                </button>
                <button
                  type="button"
                  onClick={() => selectRegionCustomers("KH-CM")}
                  className="rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700"
                >
                  Cái Mép
                </button>
                <button
                  type="button"
                  onClick={() => selectRegionCustomers("KH-MT")}
                  className="rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700"
                >
                  Miền Trung
                </button>
                <button
                  type="button"
                  onClick={() => selectRegionCustomers("KH-MB")}
                  className="rounded-md border border-sky-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700"
                >
                  Miền Bắc
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-sky-700">Chu kỳ 3 tháng:</span>
                {(
                  [
                    { id: "all", label: "Tất cả" },
                    { id: "eligible", label: "✅ Chưa gửi / Đến hạn (≥ 90 ngày)" },
                    { id: "cooldown", label: "⏳ Mới gửi (< 90 ngày)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEmailCooldownFilter(opt.id)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                      emailCooldownFilter === opt.id
                        ? "border-slate-800 bg-slate-800 text-white"
                        : "border-sky-200 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile & iPad Customer Cards */}
          <div className="space-y-3 lg:hidden">
            {filteredCustomers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
                Chưa có khách hàng nào. Bấm <b>&ldquo;Thêm khách hàng&rdquo;</b> để bắt đầu!
              </div>
            ) : (
              filteredCustomers.map((c) => {
                const ctCount = contracts.filter((ct) => ct.customerId === c.id).length;
                const parsed = parseCustomerNotes(c.notes);
                const totalCoop = ctCount + parsed.meta.pastCoopCount;
                const lastMail = parsed.meta.emailLogs[0];
                const mailCooldown = getEmailCooldownStatus(parsed.meta.emailLogs);
                const isSelected = selectedCustomerIds.includes(c.id);
                const completeness = getCustomerCompleteness(c);
                return (
                <div key={c.id} className={`rounded-xl border p-4 shadow-2xs space-y-2.5 transition ${isSelected ? "border-sky-400 bg-sky-50/40 ring-1 ring-sky-200" : "border-slate-200 bg-white"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSelectCustomer(c.id)}
                        aria-label="Chọn khách hàng để gửi mail"
                        className="mt-0.5 shrink-0 text-sky-600"
                      >
                        {isSelected ? <CheckSquare size={18} /> : <Square size={18} className="text-slate-400" />}
                      </button>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900">{c.companyName}</span>
                          {completeness.isComplete ? (
                            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              ✓ Đủ thông tin
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              Thiếu: {completeness.missing.join(", ")}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {c.industry || "Khác"}{c.taxCode ? ` • MST: ${c.taxCode}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${totalCoop > 0 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"}`}>
                        <Handshake size={11} /> {totalCoop > 0 ? `Đã hợp tác ${totalCoop} lần` : "Tiềm năng (0 lần)"}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {ctCount} HĐ ERP
                      </span>
                    </div>
                  </div>
                  {(parsed.meta.coopNote || lastMail) && (
                    <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 px-3 py-1.5 text-[11px] text-slate-700 space-y-0.5">
                      {parsed.meta.coopNote && <div>📝 {renderTextWithLinks(parsed.meta.coopNote)}</div>}
                      {lastMail && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                          <span className="text-sky-700">
                            ✉️ Gửi mail gần nhất: {new Date(lastMail.date).toLocaleDateString("vi-VN")} ({lastMail.mode === "ERP_SMTP" ? "ERP" : "Gmail tay"})
                          </span>
                          {mailCooldown.status === "cooldown" ? (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                              ⏳ Chờ thêm {mailCooldown.daysRemaining} ngày (chu kỳ 3 tháng)
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                              ✅ Đến hạn gửi lại (≥ 90 ngày)
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {(c.contactPerson || c.phone || c.email || (parsed.meta.extraContacts && parsed.meta.extraContacts.length > 0)) && (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 space-y-1.5">
                      {(c.contactPerson || c.phone || c.email) && (
                        <div className="space-y-0.5">
                          {c.contactPerson && <div className="font-semibold text-slate-800">{c.contactPerson}</div>}
                          <div className="flex flex-wrap gap-x-3 text-[11px] text-slate-500">
                            {c.phone && <span>{c.phone}</span>}
                            {c.email && <span>{c.email}</span>}
                          </div>
                        </div>
                      )}
                      {parsed.meta.extraContacts && parsed.meta.extraContacts.length > 0 && (
                        <div className="border-t border-slate-200/70 pt-1.5 space-y-1">
                          {parsed.meta.extraContacts.map((ec, idx) => (
                            <div key={idx} className="text-[11px] text-slate-500">
                              {ec.name && <span className="font-semibold text-slate-700">{ec.name}: </span>}
                              {[ec.phone, ec.email].filter(Boolean).join(" • ")}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => openNewContract(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700"
                    >
                      <Plus size={12} /> Tạo HĐ
                    </button>
                    <button
                      type="button"
                      onClick={() => openEmailModal([c.id])}
                      className="mr-auto inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-xs font-semibold text-sky-700"
                    >
                      <Mail size={12} /> Gửi Mail
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCustomer(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Pencil size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomer(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600"
                    >
                      <Trash2 size={13} /> Xóa
                    </button>
                  </div>
                </div>
                );
              })
            )}
          </div>

          {/* Desktop Customers Table */}
          <div className="hidden lg:block overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-3 py-3 text-center">
                    <button
                      type="button"
                      onClick={
                        selectedCustomerIds.length === filteredCustomers.filter((c) => c.email?.includes("@")).length &&
                        selectedCustomerIds.length > 0
                          ? () => setSelectedCustomerIds([])
                          : selectFilteredCustomers
                      }
                      title="Chọn / Bỏ chọn tất cả"
                      className="text-sky-600"
                    >
                      {selectedCustomerIds.length > 0 ? <CheckSquare size={15} /> : <Square size={15} className="text-slate-400" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Doanh nghiệp</th>
                  <th className="px-4 py-3 whitespace-nowrap">Ngành nghề</th>
                  <th className="px-4 py-3 whitespace-nowrap">Người liên hệ</th>
                  <th className="px-3 py-3 text-center whitespace-nowrap">Hợp tác &amp; HĐ</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                      Chưa có khách hàng nào. Bấm <b>&ldquo;Thêm khách hàng&rdquo;</b> để lưu danh bạ đối tác B2B!
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => {
                    const ctCount = contracts.filter((ct) => ct.customerId === c.id).length;
                    const parsed = parseCustomerNotes(c.notes);
                    const totalCoop = ctCount + parsed.meta.pastCoopCount;
                    const lastMail = parsed.meta.emailLogs[0];
                    const isSelected = selectedCustomerIds.includes(c.id);
                    const completeness = getCustomerCompleteness(c);
                    return (
                      <tr key={c.id} className={`transition-colors ${isSelected ? "bg-sky-50/60" : "hover:bg-slate-50/70"}`}>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSelectCustomer(c.id)}
                            aria-label="Chọn khách hàng"
                            className="text-sky-600"
                          >
                            {isSelected ? <CheckSquare size={16} /> : <Square size={16} className="text-slate-400" />}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{c.companyName}</span>
                            {c.code && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                                {c.code}
                              </span>
                            )}
                            {completeness.isComplete ? (
                              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                ✓ Đủ thông tin
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                Thiếu: {completeness.missing.join(", ")}
                              </span>
                            )}
                          </div>
                          {c.address && <div className="mt-0.5 text-xs text-slate-400 truncate max-w-md">{c.address}</div>}
                          {parsed.meta.coopNote && (
                            <div className="mt-0.5 text-[11px] font-medium text-emerald-700 truncate max-w-md">
                              📝 {renderTextWithLinks(parsed.meta.coopNote)}
                            </div>
                          )}
                          {lastMail && (
                            <div className="mt-0.5 text-[10px] font-medium text-sky-600">
                              ✉️ Mail gần nhất: {new Date(lastMail.date).toLocaleDateString("vi-VN")} ({lastMail.mode === "ERP_SMTP" ? "ERP" : "Gmail tay"})
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                            {c.industry}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-600">
                          {c.contactPerson && <div className="font-semibold text-slate-800">{c.contactPerson}</div>}
                          <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500">
                            {c.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone size={11} /> {c.phone}
                              </span>
                            )}
                            {c.email && (
                              <span className="inline-flex items-center gap-1">
                                <Mail size={11} /> {c.email}
                              </span>
                            )}
                          </div>
                          {parsed.meta.extraContacts && parsed.meta.extraContacts.length > 0 && (
                            <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5">
                              {parsed.meta.extraContacts.map((ec, idx) => (
                                <div key={idx} className="text-[11px] text-slate-500">
                                  {ec.name && <span className="font-semibold text-slate-700">{ec.name}</span>}
                                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                                    {ec.phone && (
                                      <span className="inline-flex items-center gap-1">
                                        <Phone size={10} /> {ec.phone}
                                      </span>
                                    )}
                                    {ec.email && (
                                      <span className="inline-flex items-center gap-1">
                                        <Mail size={10} /> {ec.email}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                totalCoop > 0
                                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              <Handshake size={11} />
                              {totalCoop > 0 ? `Đã hợp tác ${totalCoop} lần` : "Chưa hợp tác"}
                            </span>
                            <button
                              type="button"
                              onClick={() => openNewContract(c.id)}
                              title="Bấm để tạo thêm hợp đồng cho khách hàng này"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#C8102E]"
                            >
                              <FileText size={11} /> {ctCount} HĐ ERP • + Tạo HĐ
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEmailModal([c.id])}
                              title="Gửi Email chăm sóc / quảng bá cho khách hàng này"
                              className="rounded-lg p-1.5 text-sky-600 hover:bg-sky-50"
                            >
                              <Mail size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditCustomer(c)}
                              title="Sửa thông tin khách hàng"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(c)}
                              title="Xóa khách hàng"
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

      {/* CUSTOMER MODAL */}
      {custModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <h2 className="text-base font-bold">
                {custForm.id ? "Cập nhật khách hàng" : "Thêm khách hàng doanh nghiệp"}
              </h2>
              <button type="button" onClick={() => setCustModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã khách hàng</label>
                  <input
                    type="text"
                    value={custForm.code}
                    onChange={(e) => setCustForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="KH-001"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tên công ty / Cảng / Nhà máy <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={custForm.companyName}
                    onChange={(e) => setCustForm((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder="VD: Cảng SPCT / TH true MILK"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngành nghề</label>
                  <select
                    value={custForm.industry}
                    onChange={(e) => setCustForm((p) => ({ ...p, industry: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                  {custForm.industry === "Khác" && (
                    <input
                      type="text"
                      value={custForm.customIndustry}
                      onChange={(e) => setCustForm((p) => ({ ...p, customIndustry: e.target.value }))}
                      placeholder="Nhập ngành cụ thể (VD: Xi măng, Thép, Năng lượng...)"
                      className="mt-2 w-full rounded-lg border border-amber-300 bg-amber-50/40 px-3 py-2 text-sm outline-none focus:border-[#C8102E] focus:bg-white"
                    />
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã số thuế</label>
                  <input
                    type="text"
                    value={custForm.taxCode}
                    onChange={(e) => setCustForm((p) => ({ ...p, taxCode: e.target.value }))}
                    placeholder="VD: 030xxxxxxx"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    Thông tin liên hệ chính
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCustForm((p) => ({
                        ...p,
                        extraContacts: [...p.extraContacts, { name: "", phone: "", email: "" }],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50"
                  >
                    <Plus size={12} /> Thêm người liên hệ / SĐT
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Người liên hệ</label>
                    <input
                      type="text"
                      value={custForm.contactPerson}
                      onChange={(e) => setCustForm((p) => ({ ...p, contactPerson: e.target.value }))}
                      placeholder="Anh/Chị phụ trách kỹ thuật"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Số điện thoại</label>
                    <input
                      type="text"
                      value={custForm.phone}
                      onChange={(e) => setCustForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="09xx xxx xxx"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Email chính</label>
                    <input
                      type="email"
                      value={custForm.email}
                      onChange={(e) => setCustForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="contact@company.com"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                </div>

                {custForm.extraContacts.length > 0 && (
                  <div className="space-y-2 border-t border-slate-200/80 pt-3">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Đầu mối liên hệ phụ ({custForm.extraContacts.length})
                    </div>
                    {custForm.extraContacts.map((ec, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center"
                      >
                        <input
                          type="text"
                          value={ec.name}
                          onChange={(e) =>
                            setCustForm((p) => ({
                              ...p,
                              extraContacts: p.extraContacts.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="Phòng ban / Người liên hệ"
                          className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                        />
                        <input
                          type="text"
                          value={ec.phone}
                          onChange={(e) =>
                            setCustForm((p) => ({
                              ...p,
                              extraContacts: p.extraContacts.map((item, i) =>
                                i === idx ? { ...item, phone: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="SĐT / Máy lẻ (Ext...)"
                          className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                        />
                        <input
                          type="text"
                          value={ec.email}
                          onChange={(e) =>
                            setCustForm((p) => ({
                              ...p,
                              extraContacts: p.extraContacts.map((item, i) =>
                                i === idx ? { ...item, email: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="Email phụ (nếu có)"
                          className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCustForm((p) => ({
                              ...p,
                              extraContacts: p.extraContacts.filter((_, i) => i !== idx),
                            }))
                          }
                          title="Xóa đầu mối này"
                          className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Địa chỉ nhà máy / cảng</label>
                <input
                  type="text"
                  value={custForm.address}
                  onChange={(e) => setCustForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Địa chỉ cụ thể để đội kỹ sư di chuyển"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <Handshake size={14} /> Lịch sử Hợp tác (Đã hợp tác bao nhiêu lần)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Số lần đã hợp tác cũ
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={custForm.pastCoopCount}
                      onChange={(e) =>
                        setCustForm((p) => ({ ...p, pastCoopCount: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      placeholder="0"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-[#C8102E]"
                    />
                    <p className="mt-1 text-[10px] text-slate-500">
                      Tự động cộng thêm số HĐ trên ERP
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Ghi chú tóm tắt các lần hợp tác
                    </label>
                    <input
                      type="text"
                      value={custForm.coopNote}
                      onChange={(e) => setCustForm((p) => ({ ...p, coopNote: e.target.value }))}
                      placeholder="VD: Đã bảo trì cẩu RTG & đại tu khung chụp Bromma năm 2023–2025..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ghi chú nội bộ</label>
                <textarea
                  rows={2}
                  value={custForm.notes}
                  onChange={(e) => setCustForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Loại thiết bị đang vận hành (Kalmar, Gottwald, cầu trục...), yêu cầu an toàn riêng..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" onClick={() => setCustModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Hủy
                </button>
                <button type="submit" disabled={savingCust} className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60">
                  {savingCust && <Loader2 size={14} className="animate-spin" />}
                  Lưu khách hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONTRACT MODAL */}
      {ctModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <h2 className="text-base font-bold">
                {ctForm.id ? "Cập nhật hợp đồng & lịch bảo trì" : "Tạo hợp đồng bảo trì / dự án mới"}
              </h2>
              <button type="button" onClick={() => setCtModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveContract} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã hợp đồng</label>
                  <input
                    type="text"
                    value={ctForm.contractCode}
                    onChange={(e) => setCtForm((p) => ({ ...p, contractCode: e.target.value }))}
                    placeholder="HD-2026-01"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Khách hàng <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={ctForm.customerId}
                    onChange={(e) => setCtForm((p) => ({ ...p, customerId: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName} {c.code ? `(${c.code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tên hợp đồng / Hạng mục <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={ctForm.title}
                  onChange={(e) => setCtForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="VD: Bảo trì định kỳ 4 cẩu giàn RTG Kalmar năm 2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Loại dịch vụ</label>
                  <select
                    value={ctForm.serviceType}
                    onChange={(e) => setCtForm((p) => ({ ...p, serviceType: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {SERVICE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Giá trị hợp đồng (VND)</label>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={ctForm.valueVnd}
                    onChange={(e) => setCtForm((p) => ({ ...p, valueVnd: e.target.value }))}
                    placeholder="VD: 250000000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
                  <select
                    value={ctForm.status}
                    onChange={(e) => setCtForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {CONTRACT_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày bắt đầu</label>
                  <input
                    type="date"
                    value={ctForm.startDate}
                    onChange={(e) => setCtForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày hết hạn HĐ</label>
                  <input
                    type="date"
                    value={ctForm.endDate}
                    onChange={(e) => setCtForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Chu kỳ bảo trì</label>
                  <select
                    value={ctForm.maintenanceCycle}
                    onChange={(e) => setCtForm((p) => ({ ...p, maintenanceCycle: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {CYCLES.map((cy) => (
                      <option key={cy} value={cy}>{cy}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-indigo-900">
                    Ngày bảo trì kế tiếp (nhắc trước 14 ngày)
                  </label>
                  <input
                    type="date"
                    value={ctForm.nextMaintenanceDate}
                    onChange={(e) => setCtForm((p) => ({ ...p, nextMaintenanceDate: e.target.value }))}
                    className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-indigo-900">Kỹ sư phụ trách chính</label>
                  <select
                    value={ctForm.assignedStaff}
                    onChange={(e) => setCtForm((p) => ({ ...p, assignedStaff: e.target.value }))}
                    className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    <option value="">— Chưa phân công —</option>
                    {staffOptions.map((s) => (
                      <option key={s.id} value={s.fullName}>
                        {s.fullName} ({s.roleVi})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ghi chú hạng mục / điều khoản</label>
                <textarea
                  rows={2}
                  value={ctForm.notes}
                  onChange={(e) => setCtForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Điều khoản tạm ứng, thanh toán, phụ tùng đi kèm..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" onClick={() => setCtModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Hủy
                </button>
                <button type="submit" disabled={savingCt} className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60">
                  {savingCt && <Loader2 size={14} className="animate-spin" />}
                  Lưu hợp đồng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EMAIL OUTREACH MODAL */}
      {emailModalOpen && (
        <CrmEmailModal
          customers={customers}
          initialSelectedIds={emailInitialIds}
          onClose={() => setEmailModalOpen(false)}
          onDone={() => router.refresh()}
        />
      )}
    </div>
  );
}

function KpiCard({
  icon,
  bg,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-slate-500 truncate">{label}</div>
        <div className="text-xl font-bold leading-tight text-slate-900">{value}</div>
        <div className="mt-0.5 text-[10px] text-slate-400 truncate">{sub}</div>
      </div>
    </div>
  );
}
