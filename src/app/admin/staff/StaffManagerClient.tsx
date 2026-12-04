"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Users,
  UserPlus,
  UserCheck,
  Globe,
  Award,
  AlertTriangle,
  Search,
  Pencil,
  Trash2,
  X,
  UploadCloud,
  Phone,
  Mail,
  Briefcase,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  FileText,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  upsertStaff,
  deleteStaff,
  toggleStaffWebsiteVisibility,
  addStaffCertificate,
  deleteStaffCertificate,
} from "@/actions/staff";

export interface StaffCertificateDTO {
  id: number;
  staffId: number;
  name: string;
  nameEn: string | null;
  issuer: string | null;
  year: string | null;
  expiresAt: string | null;
  imageUrl: string | null;
  createdAt: string;
}

export interface StaffDTO {
  id: number;
  employeeCode: string | null;
  fullName: string;
  fullNameEn: string | null;
  department: string;
  roleVi: string;
  roleEn: string | null;
  phone: string | null;
  email: string | null;
  avatarUrl: string | null;
  joinDate: string | null;
  status: string;
  experience: string | null;
  specialization: string | null;
  languages: string | null;
  notes: string | null;
  monthlySalaryVnd?: number;
  showOnWebsite: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  certificates: StaffCertificateDTO[];
}

export interface StaffDocumentLite {
  id: number;
  code: string | null;
  title: string;
  category: string;
  status: string;
  partyName: string | null;
  signedDate: string | null;
  expiresAt: string | null;
  feeVnd: number;
  createdAt: string;
}

const DEPARTMENTS = [
  "Ban Giám đốc",
  "Kỹ thuật",
  "Bảo trì & Vận hành",
  "Thiết kế & Thi công",
  "Kinh doanh",
  "Hành chính - Nhân sự",
  "Kế toán - Tài chính",
];

const STATUS_OPTIONS = [
  "Đang làm việc",
  "Thời vụ / CTV",
  "Lưu hồ sơ (Chưa ký HĐ)",
  "Đã xong đợt (Lưu CTV)",
  "Tạm nghỉ",
  "Đã nghỉ",
];

function formatVnDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const parts = dateStr.slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
}

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

function getContractsForStaff(staff: StaffDTO, docs: StaffDocumentLite[]) {
  const name = staff.fullName.trim().toLowerCase();
  const code = (staff.employeeCode || "").trim().toLowerCase();
  return docs.filter((d) => {
    const party = (d.partyName || "").trim().toLowerCase();
    const title = (d.title || "").trim().toLowerCase();
    if (name && (party.includes(name) || title.includes(name))) return true;
    if (code && code.length >= 3 && (party.includes(code) || title.includes(code))) return true;
    return false;
  });
}

function isExecutiveOwner(staff: StaffDTO): boolean {
  const dept = (staff.department || "").toLowerCase();
  const role = (staff.roleVi || "").toLowerCase();
  return (
    dept.includes("ban giám đốc") ||
    role.includes("tổng giám đốc") ||
    role.includes("ceo") ||
    role.includes("chủ tịch")
  );
}

function getStaffContractSummary(staff: StaffDTO, docs: StaffDocumentLite[]) {
  const matchedDocs = getContractsForStaff(staff, docs);
  const now = Date.now();
  const activeContract =
    matchedDocs.find((d) => {
      if (d.status === "Hết hiệu lực") return false;
      if (!d.expiresAt) return true;
      const t = new Date(d.expiresAt).getTime();
      return !Number.isNaN(t) && t >= now;
    }) || null;

  let daysLeft: number | null = null;
  if (activeContract?.expiresAt) {
    const t = new Date(activeContract.expiresAt).getTime();
    if (!Number.isNaN(t)) {
      daysLeft = Math.ceil((t - now) / (24 * 60 * 60 * 1000));
    }
  }
  return { matchedDocs, activeContract, daysLeft };
}

function getCertExpiryState(expiresAt: string | null): "none" | "expired" | "expiring" | "valid" {
  if (!expiresAt) return "none";
  const now = Date.now();
  const exp = new Date(expiresAt).getTime();
  if (Number.isNaN(exp)) return "none";
  if (exp < now) return "expired";
  const sixtyDays = 60 * 24 * 60 * 60 * 1000;
  if (exp - now <= sixtyDays) return "expiring";
  return "valid";
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase();
}

const EMPTY_FORM = {
  id: undefined as number | undefined,
  employeeCode: "",
  fullName: "",
  fullNameEn: "",
  department: "Kỹ thuật",
  roleVi: "",
  roleEn: "",
  phone: "",
  email: "",
  avatarUrl: "",
  joinDate: "",
  status: "Đang làm việc",
  experience: "",
  specialization: "",
  languages: "Tiếng Việt / English",
  notes: "",
  monthlySalaryVnd: 0,
  showOnWebsite: false,
  displayOrder: 0,
};

export default function StaffManagerClient({
  initialStaff,
  initialStaffDocs = [],
}: {
  initialStaff: StaffDTO[];
  initialStaffDocs?: StaffDocumentLite[];
}) {
  const router = useRouter();
  const [staffList, setStaffList] = useState<StaffDTO[]>(initialStaff);
  useEffect(() => {
    setStaffList(initialStaff);
  }, [initialStaff]);

  const [historyStaff, setHistoryStaff] = useState<StaffDTO | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "contracted" | "pool">("all");
  const [deleteStaffTarget, setDeleteStaffTarget] = useState<StaffDTO | null>(null);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [webOnly, setWebOnly] = useState(false);

  // Staff modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Certificates modal state
  const [certStaffId, setCertStaffId] = useState<number | null>(null);
  const [certForm, setCertForm] = useState({
    name: "",
    nameEn: "",
    issuer: "",
    year: new Date().getFullYear().toString(),
    expiresAt: "",
    imageUrl: "",
  });
  const [certFeedback, setCertFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [savingCert, setSavingCert] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const certInputRef = useRef<HTMLInputElement>(null);

  const [busyId, setBusyId] = useState<number | null>(null);

  const activeCertStaff = useMemo(
    () => staffList.find((s) => s.id === certStaffId) || null,
    [staffList, certStaffId]
  );

  // Stats
  const stats = useMemo(() => {
    const total = staffList.length;
    const active = staffList.filter((s) => s.status === "Đang làm việc").length;
    const onWeb = staffList.filter((s) => s.showOnWebsite && s.status === "Đang làm việc").length;
    let contracted = 0;
    let pool = 0;
    let expiringCerts = 0;
    for (const s of staffList) {
      if (!isExecutiveOwner(s)) {
        const { activeContract } = getStaffContractSummary(s, initialStaffDocs);
        if (activeContract) contracted++;
        else pool++;
      }
      for (const c of s.certificates) {
        const st = getCertExpiryState(c.expiresAt);
        if (st === "expired" || st === "expiring") expiringCerts++;
      }
    }
    return { total, active, onWeb, expiringCerts, contracted, pool };
  }, [staffList, initialStaffDocs]);

  // Filtered staff
  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffList.filter((s) => {
      if (activeTab !== "all") {
        if (isExecutiveOwner(s)) return false;
        const { activeContract } = getStaffContractSummary(s, initialStaffDocs);
        if (activeTab === "contracted" && !activeContract) return false;
        if (activeTab === "pool" && activeContract) return false;
      }
      if (deptFilter !== "all" && s.department !== deptFilter) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (webOnly && !s.showOnWebsite) return false;
      if (q) {
        const hay = [
          s.fullName,
          s.fullNameEn,
          s.employeeCode,
          s.roleVi,
          s.roleEn,
          s.department,
          s.phone,
          s.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [staffList, initialStaffDocs, activeTab, search, deptFilter, statusFilter, webOnly]);

  const openCreateModal = () => {
    const nextOrder = staffList.length > 0 ? Math.max(...staffList.map((s) => s.displayOrder)) + 1 : 1;
    const nextCodeNum = String(staffList.length + 1).padStart(3, "0");
    setForm({
      ...EMPTY_FORM,
      employeeCode: `MT-${nextCodeNum}`,
      displayOrder: nextOrder,
    });
    setModalOpen(true);
  };

  const openEditModal = (staff: StaffDTO) => {
    setForm({
      id: staff.id,
      employeeCode: staff.employeeCode || "",
      fullName: staff.fullName,
      fullNameEn: staff.fullNameEn || "",
      department: staff.department || "Kỹ thuật",
      roleVi: staff.roleVi,
      roleEn: staff.roleEn || "",
      phone: staff.phone || "",
      email: staff.email || "",
      avatarUrl: staff.avatarUrl || "",
      joinDate: staff.joinDate ? staff.joinDate.slice(0, 10) : "",
      status: staff.status || "Đang làm việc",
      experience: staff.experience || "",
      specialization: staff.specialization || "",
      languages: staff.languages || "Tiếng Việt / English",
      notes: staff.notes || "",
      monthlySalaryVnd: staff.monthlySalaryVnd || 0,
      showOnWebsite: staff.showOnWebsite,
      displayOrder: staff.displayOrder,
    });
    setModalOpen(true);
  };

  const uploadToS3 = async (file: File, folder: string): Promise<string | null> => {
    const fd = new FormData();
    fd.append("folder", folder);
    fd.append("files", file);

    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || !data.success || !data.uploaded?.[0]?.url) {
      throw new Error(data.error || "Upload ảnh lên S3 thất bại");
    }
    return data.uploaded[0].url;
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadToS3(file, "staff");
      if (url) {
        setForm((prev) => ({ ...prev, avatarUrl: url }));
        toast.success("Đã tải ảnh chân dung lên MinIO S3!");
      }
    } catch (err: any) {
      toast.error(err.message || "Lỗi tải ảnh");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleCertImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCert(true);
    setCertFeedback(null);
    try {
      const url = await uploadToS3(file, "certificates");
      if (url) {
        setCertForm((prev) => ({ ...prev, imageUrl: url }));
        setCertFeedback({ type: "success", text: "Đã tải ảnh chứng chỉ lên MinIO S3! Bấm 'Lưu chứng chỉ' để hoàn tất." });
        toast.success("Đã tải ảnh chứng chỉ lên MinIO S3!");
      }
    } catch (err: any) {
      const msg = err?.message || "Lỗi tải ảnh chứng chỉ lên S3";
      setCertFeedback({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setUploadingCert(false);
      if (certInputRef.current) certInputRef.current.value = "";
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await upsertStaff({
      ...form,
      joinDate: form.joinDate || null,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(form.id ? "Đã cập nhật hồ sơ nhân sự!" : "Đã thêm nhân sự mới!");
    setModalOpen(false);
    router.refresh();
  };

  const handleDeleteStaff = (staff: StaffDTO) => {
    setDeleteStaffTarget(staff);
  };

  const executeDeleteStaff = async (staff: StaffDTO) => {
    setBusyId(staff.id);
    const res = await deleteStaff(staff.id);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Đã xóa nhân sự!");
      router.refresh();
    }
  };

  const handleToggleWeb = async (staff: StaffDTO) => {
    setBusyId(staff.id);
    const next = !staff.showOnWebsite;
    const res = await toggleStaffWebsiteVisibility(staff.id, next);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(next ? `Đã bật hiển thị "${staff.fullName}" lên Trang chủ` : `Đã ẩn "${staff.fullName}" khỏi Trang chủ`);
      router.refresh();
    }
  };

  const handleAddCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certStaffId) return;
    setCertFeedback(null);

    if (!certForm.name.trim()) {
      setCertFeedback({ type: "error", text: "Vui lòng nhập Tên chứng chỉ trước khi lưu!" });
      return;
    }

    setSavingCert(true);
    try {
      const res = await fetch("/api/admin/staff/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId: certStaffId,
          name: certForm.name,
          nameEn: certForm.nameEn,
          issuer: certForm.issuer,
          year: certForm.year,
          expiresAt: certForm.expiresAt || null,
          imageUrl: certForm.imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const msg = data.error || "Không thể lưu chứng chỉ!";
        setCertFeedback({ type: "error", text: msg });
        toast.error(msg);
        return;
      }

      if (data.certificate) {
        setStaffList((prev) =>
          prev.map((s) =>
            s.id === certStaffId
              ? { ...s, certificates: [data.certificate, ...s.certificates] }
              : s
          )
        );
      }

      setCertFeedback({ type: "success", text: "Đã thêm chứng chỉ mới thành công!" });
      toast.success("Đã thêm chứng chỉ mới!");
      setCertForm({
        name: "",
        nameEn: "",
        issuer: "",
        year: new Date().getFullYear().toString(),
        expiresAt: "",
        imageUrl: "",
      });
      router.refresh();
    } catch (err: any) {
      const msg = err?.message || "Lỗi kết nối máy chủ khi lưu chứng chỉ!";
      setCertFeedback({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setSavingCert(false);
    }
  };

  const handleDeleteCert = async (certId: number) => {
    if (!confirm("Xóa chứng chỉ này?")) return;
    setCertFeedback(null);
    try {
      const res = await fetch(`/api/admin/staff/certificates?id=${certId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const msg = data.error || "Không thể xóa chứng chỉ!";
        setCertFeedback({ type: "error", text: msg });
        toast.error(msg);
        return;
      }

      setStaffList((prev) =>
        prev.map((s) =>
          s.id === certStaffId
            ? { ...s, certificates: s.certificates.filter((c) => c.id !== certId) }
            : s
        )
      );
      toast.success("Đã xóa chứng chỉ!");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Lỗi khi xóa chứng chỉ!");
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard
          icon={<Users className="text-blue-600" size={18} />}
          bg="bg-blue-50"
          label="Tổng nhân sự"
          value={stats.total}
        />
        <KpiCard
          icon={<UserCheck className="text-emerald-600" size={18} />}
          bg="bg-emerald-50"
          label="Đang làm việc"
          value={stats.active}
        />
        <KpiCard
          icon={<Globe className="text-indigo-600" size={18} />}
          bg="bg-indigo-50"
          label="Hiển thị Web"
          value={stats.onWeb}
        />
        <KpiCard
          icon={<AlertTriangle className={stats.expiringCerts > 0 ? "text-amber-600" : "text-slate-400"} size={18} />}
          bg={stats.expiringCerts > 0 ? "bg-amber-50" : "bg-slate-100"}
          label="Chứng chỉ sắp hết hạn"
          value={stats.expiringCerts}
        />
      </div>

      {/* Tabs + Toolbar */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "all" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Tất cả ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("contracted")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "contracted" ? "bg-white text-emerald-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            📋 Đang ký HĐ ({stats.contracted})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pool")}
            className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
              activeTab === "pool" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            🗂️ Lưu hồ sơ / Chưa ký HĐ ({stats.pool})
          </button>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[200px]">
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, mã NV, chức vụ..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8.5 pr-3 text-xs text-slate-800 outline-none focus:border-[#C8102E] focus:bg-white"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
          >
            <option value="all">Tất cả phòng ban</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
          >
            <option value="all">Tất cả trạng thái</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setWebOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              webOnly
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Globe size={13} />
            Hiện Web
          </button>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#a60d26] whitespace-nowrap"
        >
          <UserPlus size={14} />
          Thêm nhân sự
        </button>
        </div>
      </div>

      {/* Mobile & iPad Card View (no horizontal scrollbar) */}
      <div className="space-y-3 lg:hidden">
        {filteredStaff.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
            Không tìm thấy nhân sự phù hợp.
          </div>
        ) : (
          filteredStaff.map((staff) => {
            const hasCertWarning = staff.certificates.some((c) => {
              const st = getCertExpiryState(c.expiresAt);
              return st === "expired" || st === "expiring";
            });
            const { matchedDocs, activeContract, daysLeft } = getStaffContractSummary(staff, initialStaffDocs);
            return (
              <div key={staff.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    {staff.avatarUrl ? (
                      <img
                        src={staff.avatarUrl}
                        alt={staff.fullName}
                        className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover bg-slate-100"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {getInitials(staff.fullName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-900">{staff.fullName}</span>
                        {staff.employeeCode && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                            {staff.employeeCode}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600">
                        {staff.roleVi} • {staff.department}
                      </div>
                      {(staff.phone || staff.email) && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
                          {staff.phone && <span>{staff.phone}</span>}
                          {staff.email && <span>{staff.email}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      staff.status === "Đang làm việc"
                        ? "bg-emerald-50 text-emerald-700"
                        : staff.status === "Thời vụ / CTV"
                        ? "bg-purple-50 text-purple-700"
                        : staff.status === "Lưu hồ sơ (Chưa ký HĐ)"
                        ? "bg-slate-100 text-slate-600"
                        : staff.status === "Đã xong đợt (Lưu CTV)"
                        ? "bg-blue-50 text-blue-700"
                        : staff.status === "Tạm nghỉ"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {staff.status}
                  </span>
                </div>

                {/* Active Contract Status Strip */}
                {isExecutiveOwner(staff) ? (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
                    👔 Ban Giám đốc — Đại diện pháp luật (Người ký hợp đồng &amp; duyệt chi)
                  </div>
                ) : (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                    {activeContract ? (
                      <div className="text-emerald-800 font-medium">
                        📋 Đang ký HĐ:{" "}
                        <strong>
                          {activeContract.expiresAt
                            ? `Đến ${formatVnDate(activeContract.expiresAt)}${daysLeft !== null ? ` (còn ${daysLeft} ngày)` : ""}`
                            : "Vô thời hạn"}
                        </strong>
                      </div>
                    ) : (
                      <div className="text-slate-500">
                        🗂️ Chưa có HĐ hiệu lực {matchedDocs.length > 0 ? `(đã làm ${matchedDocs.length} đợt cũ)` : "(lưu hồ sơ dự phòng)"}
                      </div>
                    )}
                    <Link
                      href={`/admin/documents?newSeasonalFor=${staff.id}`}
                      className="inline-flex items-center gap-1 font-bold text-[#C8102E] hover:underline"
                    >
                      + Ký HĐ thời vụ
                    </Link>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isExecutiveOwner(staff) && (
                      <button
                        type="button"
                        onClick={() => setHistoryStaff(staff)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                          matchedDocs.length > 0
                            ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        <FileText size={13} /> HĐ ({matchedDocs.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCertStaffId(staff.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                        hasCertWarning
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <Award size={13} /> CC ({staff.certificates.length})
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busyId === staff.id}
                      onClick={() => handleToggleWeb(staff)}
                      title={staff.showOnWebsite ? "Đang hiện trên Web" : "Đang ẩn khỏi Web"}
                      className={`rounded-lg border p-1.5 ${
                        staff.showOnWebsite
                          ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                          : "border-slate-200 bg-white text-slate-400"
                      }`}
                    >
                      {staff.showOnWebsite ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(staff)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStaff(staff)}
                      className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Staff Table */}
      <div className="hidden lg:block overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Nhân sự</th>
                <th className="px-4 py-3 whitespace-nowrap">Chức vụ &amp; Phòng ban</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Chứng chỉ</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Trạng thái</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">
                    Không tìm thấy nhân sự phù hợp.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((staff) => {
                  const hasCertWarning = staff.certificates.some((c) => {
                    const st = getCertExpiryState(c.expiresAt);
                    return st === "expired" || st === "expiring";
                  });

                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {staff.avatarUrl ? (
                            <img
                              src={staff.avatarUrl}
                              alt={staff.fullName}
                              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover bg-slate-100"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                              {getInitials(staff.fullName)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 whitespace-nowrap">{staff.fullName}</span>
                              {staff.employeeCode && (
                                <span className="shrink-0 whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                                  {staff.employeeCode}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400">
                              {staff.fullNameEn && <span className="whitespace-nowrap">{staff.fullNameEn}</span>}
                              {staff.phone && (
                                <span className="inline-flex items-center gap-1 text-slate-500 whitespace-nowrap">
                                  <Phone size={10} /> {staff.phone}
                                </span>
                              )}
                              {staff.email && (
                                <span className="inline-flex items-center gap-1 text-slate-500 whitespace-nowrap">
                                  <Mail size={10} /> {staff.email}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 whitespace-nowrap">{staff.roleVi}</div>
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500 whitespace-nowrap">
                          <Briefcase size={11} className="text-slate-400 shrink-0" />
                          <span>{staff.department}</span>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCertStaffId(staff.id)}
                            title="Xem & chỉnh sửa chứng chỉ"
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                              hasCertWarning
                                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                            }`}
                          >
                            <Award size={12} />
                            <span>{staff.certificates.length}</span>
                            {hasCertWarning && <AlertTriangle size={11} className="text-amber-600" />}
                          </button>
                          {!isExecutiveOwner(staff) && (() => {
                            const matchedDocs = getContractsForStaff(staff, initialStaffDocs);
                            return (
                              <button
                                type="button"
                                onClick={() => setHistoryStaff(staff)}
                                title="Xem lịch sử hợp đồng & thuê tiếp thời vụ"
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                                  matchedDocs.length > 0
                                    ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                    : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-700"
                                }`}
                              >
                                <FileText size={12} />
                                <span>HĐ ({matchedDocs.length})</span>
                              </button>
                            );
                          })()}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {(() => {
                          const { activeContract, daysLeft } = getStaffContractSummary(staff, initialStaffDocs);
                          return (
                            <div className="flex flex-col items-center gap-1">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                                  staff.status === "Đang làm việc"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : staff.status === "Thời vụ / CTV"
                                    ? "bg-purple-50 text-purple-700"
                                    : staff.status === "Lưu hồ sơ (Chưa ký HĐ)"
                                    ? "bg-slate-100 text-slate-600"
                                    : staff.status === "Đã xong đợt (Lưu CTV)"
                                    ? "bg-blue-50 text-blue-700"
                                    : staff.status === "Tạm nghỉ"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    staff.status === "Đang làm việc"
                                      ? "bg-emerald-500"
                                      : staff.status === "Thời vụ / CTV"
                                      ? "bg-purple-500"
                                      : staff.status === "Lưu hồ sơ (Chưa ký HĐ)"
                                      ? "bg-slate-400"
                                      : staff.status === "Đã xong đợt (Lưu CTV)"
                                      ? "bg-blue-500"
                                      : staff.status === "Tạm nghỉ"
                                      ? "bg-amber-500"
                                      : "bg-slate-400"
                                  }`}
                                />
                                {staff.status}
                              </span>
                              {isExecutiveOwner(staff) ? (
                                <span className="text-[10px] font-medium text-slate-500">Đại diện pháp luật</span>
                              ) : activeContract ? (
                                <span className="text-[10px] font-semibold text-emerald-700">
                                  {activeContract.expiresAt
                                    ? `HĐ đến ${formatVnDate(activeContract.expiresAt)}${daysLeft !== null && daysLeft <= 60 ? ` (${daysLeft}d)` : ""}`
                                    : "HĐ vô thời hạn"}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400">Chưa ký HĐ</span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyId === staff.id}
                            onClick={() => handleToggleWeb(staff)}
                            title={
                              staff.showOnWebsite
                                ? `Đang hiển thị trên Trang chủ (Thứ tự #${staff.displayOrder}) — bấm để ẩn`
                                : "Đang ẩn khỏi Trang chủ — bấm để hiện"
                            }
                            className={`rounded-lg p-1.5 transition-colors ${
                              staff.showOnWebsite
                                ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                                : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            }`}
                          >
                            {staff.showOnWebsite ? <Eye size={15} /> : <EyeOff size={15} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(staff)}
                            title="Chỉnh sửa hồ sơ"
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === staff.id}
                            onClick={() => handleDeleteStaff(staff)}
                            title="Xóa nhân sự"
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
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

      {/* Create / Edit Staff Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <div>
                <h2 className="text-lg font-bold">
                  {form.id ? "Cập nhật hồ sơ nhân sự" : "Thêm nhân sự mới"}
                </h2>
                <p className="text-xs text-slate-400">
                  Thông tin nội bộ &amp; cấu hình đồng bộ ra mục Năng lực nhân sự trên Website
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Avatar + S3 Upload */}
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-white flex items-center justify-center">
                  {form.avatarUrl ? (
                    <img src={form.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <Users size={28} className="text-slate-300" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {uploadingAvatar ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                      {uploadingAvatar ? "Đang tải lên S3..." : "Tải ảnh chân dung (MinIO S3)"}
                    </button>
                    {form.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, avatarUrl: "" }))}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-600"
                      >
                        Xóa ảnh
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={form.avatarUrl}
                    onChange={(e) => setForm((p) => ({ ...p, avatarUrl: e.target.value }))}
                    placeholder="Hoặc dán URL ảnh (S3 / /uploads/...)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              {/* Basic info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã nhân viên</label>
                  <input
                    type="text"
                    value={form.employeeCode}
                    onChange={(e) => setForm((p) => ({ ...p, employeeCode: e.target.value }))}
                    placeholder="VD: MT-005"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Họ và tên (VI) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Nguyễn Văn A"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Họ và tên (EN)</label>
                  <input
                    type="text"
                    value={form.fullNameEn}
                    onChange={(e) => setForm((p) => ({ ...p, fullNameEn: e.target.value }))}
                    placeholder="Nguyen Van A"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phòng ban</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Chức vụ (VI) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.roleVi}
                    onChange={(e) => setForm((p) => ({ ...p, roleVi: e.target.value }))}
                    placeholder="Kỹ sư bảo trì"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Chức vụ (EN)</label>
                  <input
                    type="text"
                    value={form.roleEn}
                    onChange={(e) => setForm((p) => ({ ...p, roleEn: e.target.value }))}
                    placeholder="Maintenance Engineer"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              {/* Contact & HR info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Số điện thoại</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="09xx xxx xxx"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="ten@maintechvn.com.vn"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày vào làm</label>
                  <input
                    type="date"
                    value={form.joinDate}
                    onChange={(e) => setForm((p) => ({ ...p, joinDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Expertise */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Kinh nghiệm</label>
                  <input
                    type="text"
                    value={form.experience}
                    onChange={(e) => setForm((p) => ({ ...p, experience: e.target.value }))}
                    placeholder="VD: Hơn 10 năm trong lĩnh vực thiết bị cảng"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngôn ngữ</label>
                  <input
                    type="text"
                    value={form.languages}
                    onChange={(e) => setForm((p) => ({ ...p, languages: e.target.value }))}
                    placeholder="Tiếng Việt / English"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Chuyên môn chính</label>
                <input
                  type="text"
                  value={form.specialization}
                  onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
                  placeholder="VD: Cẩu giàn RTG, Reach Stackers, hệ thống thủy lực & PLC"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Lương tháng nội bộ (VND — tự tính nợ lương đầu tháng)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500000}
                    value={form.monthlySalaryVnd || ""}
                    onChange={(e) => setForm((p) => ({ ...p, monthlySalaryVnd: Number(e.target.value) || 0 }))}
                    placeholder="VD: 15000000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ghi chú nội bộ (không hiện ra web)</label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Ghi chú hợp đồng, phân công dự án..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              {/* Website Sync Toggle */}
              <div className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={form.showOnWebsite}
                    onChange={(e) => setForm((p) => ({ ...p, showOnWebsite: e.target.checked }))}
                    className="h-4 w-4 rounded border-indigo-300 text-[#C8102E] focus:ring-[#C8102E]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Hiển thị lên mục &ldquo;Năng lực nhân sự&rdquo; trên Trang chủ
                    </div>
                    <div className="text-xs text-slate-500">
                      Chỉ áp dụng khi trạng thái là &ldquo;Đang làm việc&rdquo;
                    </div>
                  </div>
                </label>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">Thứ tự:</label>
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))}
                    className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-center outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {form.id ? "Lưu thay đổi" : "Tạo nhân sự"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificates Modal */}
      {activeCertStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Award size={18} className="text-amber-400" />
                  Chứng chỉ &amp; Bằng cấp — {activeCertStaff.fullName}
                </h2>
                <p className="text-xs text-slate-400">
                  {activeCertStaff.roleVi} • {activeCertStaff.department}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCertStaffId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Add new certificate form */}
              <form onSubmit={handleAddCertificate} noValidate className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Plus size={16} className="text-[#C8102E]" />
                  Thêm chứng chỉ mới
                </div>
                {certFeedback && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      certFeedback.type === "error"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {certFeedback.text}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Tên chứng chỉ <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={certForm.name}
                      onChange={(e) => setCertForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="VD: Kalmar RTG Crane Training"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Đơn vị cấp
                    </label>
                    <input
                      type="text"
                      value={certForm.issuer}
                      onChange={(e) => setCertForm((p) => ({ ...p, issuer: e.target.value }))}
                      placeholder="VD: Kalmar, Gottwald, Cục ATLĐ"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Năm cấp</label>
                    <input
                      type="text"
                      value={certForm.year}
                      onChange={(e) => setCertForm((p) => ({ ...p, year: e.target.value }))}
                      placeholder="VD: 2026"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Ngày hết hạn (tùy chọn)
                    </label>
                    <input
                      type="date"
                      value={certForm.expiresAt}
                      onChange={(e) => setCertForm((p) => ({ ...p, expiresAt: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Ảnh scan (MinIO S3)</label>
                    <input
                      ref={certInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCertImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingCert}
                      onClick={() => certInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {uploadingCert ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                      {certForm.imageUrl ? "Đổi ảnh S3" : "Chọn ảnh chứng chỉ"}
                    </button>
                  </div>
                </div>

                {certForm.imageUrl && (
                  <div className="flex items-center gap-3 rounded-lg border bg-white p-2">
                    <img src={certForm.imageUrl} alt="Preview" className="h-12 w-16 rounded object-contain bg-slate-50" />
                    <span className="flex-1 truncate text-xs text-slate-500">{certForm.imageUrl}</span>
                    <button
                      type="button"
                      onClick={() => setCertForm((p) => ({ ...p, imageUrl: "" }))}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Bỏ
                    </button>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingCert}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60"
                  >
                    {savingCert && <Loader2 size={14} className="animate-spin" />}
                    Lưu chứng chỉ
                  </button>
                </div>
              </form>

              {/* Existing certificates list */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800">
                  Danh sách hiện có ({activeCertStaff.certificates.length})
                </h3>
                {activeCertStaff.certificates.length === 0 ? (
                  <p className="rounded-xl border border-dashed py-8 text-center text-sm text-slate-400">
                    Chưa có chứng chỉ nào được lưu.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeCertStaff.certificates.map((cert) => {
                      const expiryState = getCertExpiryState(cert.expiresAt);
                      return (
                        <div
                          key={cert.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                        >
                          <div>
                            {cert.imageUrl && (
                              <div className="mb-2.5 overflow-hidden rounded-lg bg-slate-50 border">
                                <img
                                  src={cert.imageUrl}
                                  alt={cert.name}
                                  className="h-28 w-full object-contain"
                                />
                              </div>
                            )}
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-semibold text-sm text-slate-900">{cert.name}</div>
                              <button
                                type="button"
                                onClick={() => handleDeleteCert(cert.id)}
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Xóa chứng chỉ"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              {cert.issuer && <span>{cert.issuer}</span>}
                              {cert.year && <span>• Năm {cert.year}</span>}
                            </div>
                          </div>

                          {cert.expiresAt && (
                            <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium">
                              {expiryState === "expired" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-red-600">
                                  <AlertTriangle size={12} /> Đã hết hạn ({cert.expiresAt.slice(0, 10)})
                                </span>
                              )}
                              {expiryState === "expiring" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                                  <Calendar size={12} /> Sắp hết hạn ({cert.expiresAt.slice(0, 10)})
                                </span>
                              )}
                              {expiryState === "valid" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                                  <CheckCircle2 size={12} /> Còn hạn đến {cert.expiresAt.slice(0, 10)}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAFF CONTRACT & SEASONAL WORK HISTORY MODAL */}
      {historyStaff && (() => {
        const matchedDocs = getContractsForStaff(historyStaff, initialStaffDocs);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
                <div className="min-w-0">
                  <h2 className="text-base font-bold truncate">
                    Lịch sử Hợp đồng &amp; Đợt làm việc — {historyStaff.fullName}
                  </h2>
                  <p className="text-xs text-slate-400 truncate">
                    {historyStaff.roleVi} • {historyStaff.department} • {historyStaff.status}
                    {historyStaff.phone ? ` • ${historyStaff.phone}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryStaff(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3">
                  <div className="text-xs text-indigo-900">
                    Tổng số hợp đồng / đợt đã lưu: <strong>{matchedDocs.length}</strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/documents?newSeasonalFor=${historyStaff.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#a60d26]"
                    >
                      <RefreshCw size={13} /> + Thuê tiếp (Tạo HĐ thời vụ BM-09)
                    </Link>
                    <Link
                      href="/admin/documents"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Kho Giấy tờ <ExternalLink size={12} />
                    </Link>
                  </div>
                </div>

                {matchedDocs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-10 px-4 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-600">
                      Chưa có hợp đồng nào được lưu cho {historyStaff.fullName}
                    </p>
                    <p className="text-xs text-slate-400">
                      Bấm <strong>&ldquo;+ Thuê tiếp (Tạo HĐ thời vụ BM-09)&rdquo;</strong> ở trên để soạn nhanh hợp đồng giao khoán/thời vụ và tự động lưu vào lịch sử của nhân sự này.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {matchedDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-1.5 hover:border-indigo-300 transition-colors"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {doc.code && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600">
                                  {doc.code}
                                </span>
                              )}
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                {doc.category}
                              </span>
                            </div>
                            <div className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                              {doc.title}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              doc.status === "Đã ký bản gốc"
                                ? "bg-emerald-50 text-emerald-700"
                                : doc.status === "Chờ ký"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {doc.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                          <div>
                            Ký / Bắt đầu: <strong className="text-slate-700">{formatVnDate(doc.signedDate)}</strong>
                            {doc.expiresAt && (
                              <span>
                                {" "}→ Kết thúc: <strong className="text-slate-700">{formatVnDate(doc.expiresAt)}</strong>
                              </span>
                            )}
                          </div>
                          {doc.feeVnd > 0 && (
                            <span className="font-bold text-[#C8102E]">{formatVnd(doc.feeVnd)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* CUSTOM IN-APP DELETE STAFF CONFIRMATION MODAL */}
      {deleteStaffTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200/80">
            <div className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Trash2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900">Xác nhận xóa hồ sơ nhân sự</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Bạn có chắc muốn xóa hồ sơ của <strong>{deleteStaffTarget.fullName}</strong> và toàn bộ chứng chỉ đi kèm?
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setDeleteStaffTarget(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={busyId === deleteStaffTarget.id}
                onClick={async () => {
                  const target = deleteStaffTarget;
                  setDeleteStaffTarget(null);
                  await executeDeleteStaff(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                Xóa nhân sự
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  icon,
  bg,
  label,
  value,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-slate-500 truncate">{label}</div>
        <div className="text-xl font-bold leading-tight text-slate-900">{value}</div>
      </div>
    </div>
  );
}
