"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ShieldCheck,
  UserPlus,
  Pencil,
  Trash2,
  X,
  Lock,
  Unlock,
  Loader2,
  CheckCircle2,
} from "lucide-react";

export interface AdminUserDTO {
  id: number;
  username: string;
  fullName: string | null;
  role: string;
  permissions: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const ROLE_PRESETS: Record<string, { label: string; perms: string[] }> = {
  SUPER_ADMIN: {
    label: "Giám đốc / Quản trị tối cao (Full)",
    perms: ["dashboard", "messages", "crm", "finance", "budget", "documents", "staff", "media", "trash"],
  },
  MANAGER: {
    label: "Quản lý điều hành",
    perms: ["dashboard", "messages", "crm", "finance", "documents", "staff", "media"],
  },
  ACCOUNTANT: {
    label: "Phòng Kế toán (Tài chính & Giấy tờ)",
    perms: ["dashboard", "finance", "documents", "crm"],
  },
  SALES: {
    label: "Phòng Kinh doanh (Tin nhắn & CRM)",
    perms: ["dashboard", "messages", "crm", "documents", "media"],
  },
  HR: {
    label: "Phòng Hành chính – Nhân sự (HR)",
    perms: ["dashboard", "staff", "documents", "media"],
  },
  STAFF: {
    label: "Phòng Kỹ thuật (Lịch bảo trì & Ảnh)",
    perms: ["dashboard", "crm", "media"],
  },
};

const PERMISSION_OPTIONS = [
  { key: "dashboard", label: "Tổng quan & Biểu đồ" },
  { key: "messages", label: "Tin nhắn khách hàng" },
  { key: "crm", label: "Khách hàng & Hợp đồng" },
  { key: "finance", label: "Tài chính (Thu – Chi – Công nợ)" },
  { key: "budget", label: "Dự toán & Lãi/Lỗ HĐ (Mật - Giám đốc)" },
  { key: "documents", label: "Giấy tờ & Hợp đồng Online" },
  { key: "staff", label: "Quản lý Nhân sự" },
  { key: "media", label: "Kho Ảnh S3" },
  { key: "trash", label: "Thùng rác" },
];

const EMPTY_FORM = {
  id: undefined as number | undefined,
  username: "",
  fullName: "",
  password: "",
  confirmPassword: "",
  role: "SALES",
  perms: ["dashboard", "messages", "crm", "media"] as string[],
  isActive: true,
};

export default function UsersManagerClient({ initialUsers }: { initialUsers: AdminUserDTO[] }) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserDTO[]>(initialUsers);
  useEffect(() => setUsers(initialUsers), [initialUsers]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (u: AdminUserDTO) => {
    const parsedPerms =
      u.permissions === "all"
        ? PERMISSION_OPTIONS.map((p) => p.key)
        : u.permissions
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean);

    setForm({
      id: u.id,
      username: u.username,
      fullName: u.fullName || "",
      password: "",
      confirmPassword: "",
      role: u.username === "admin" ? "SUPER_ADMIN" : u.role,
      perms: parsedPerms,
      isActive: u.isActive,
    });
    setModalOpen(true);
  };

  const handleRoleChange = (newRole: string) => {
    const preset = ROLE_PRESETS[newRole];
    setForm((p) => ({
      ...p,
      role: newRole,
      perms: preset ? preset.perms : p.perms,
    }));
  };

  const togglePerm = (key: string) => {
    setForm((p) => {
      const exists = p.perms.includes(key);
      return {
        ...p,
        perms: exists ? p.perms.filter((k) => k !== key) : [...p.perms, key],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password && form.password !== form.confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id,
          username: form.username,
          fullName: form.fullName,
          password: form.password,
          role: form.role,
          permissions: form.role === "SUPER_ADMIN" ? "all" : form.perms.join(","),
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu tài khoản!");
        return;
      }
      if (form.id) {
        setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      } else {
        setUsers((prev) => [...prev, data.user]);
      }
      toast.success(form.id ? "Đã cập nhật tài khoản!" : "Đã tạo tài khoản mới!");
      setModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: AdminUserDTO) => {
    if (u.username === "admin") return;
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: u.id,
          username: u.username,
          fullName: u.fullName,
          role: u.role,
          permissions: u.permissions,
          isActive: !u.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể đổi trạng thái!");
        return;
      }
      setUsers((prev) => prev.map((item) => (item.id === u.id ? data.user : item)));
      toast.success(data.user.isActive ? `Đã mở khóa "${u.username}"` : `Đã tạm khóa "${u.username}"`);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối!");
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<AdminUserDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = (u: AdminUserDTO) => {
    if (u.username === "admin") return;
    setDeleteTarget(u);
  };

  const executeDelete = async (u: AdminUserDTO) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users?id=${u.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể xóa tài khoản!");
        return;
      }
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      toast.success("Đã xóa tài khoản!");
      router.refresh();
    } catch {
      toast.error("Lỗi khi xóa!");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Info Banner + Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách tài khoản đăng nhập ({users.length})
            </h2>
            <p className="text-xs text-slate-500">
              Tài khoản <b>admin</b> được giữ cố định làm Quản trị tối cao. Tạo thêm tài khoản riêng và cấp quyền theo vai trò cho từng nhân sự.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
        >
          <UserPlus size={15} /> Cấp tài khoản mới
        </button>
      </div>

      {/* Mobile & iPad Card View (no horizontal scrollbar) */}
      <div className="space-y-3 lg:hidden">
        {users.map((u) => {
          const isDefaultAdmin = u.username === "admin";
          const roleLabel = ROLE_PRESETS[u.role]?.label || u.role;
          const permKeys =
            u.permissions === "all" || isDefaultAdmin
              ? ["Toàn quyền hệ thống"]
              : u.permissions
                  .split(",")
                  .map((k) => PERMISSION_OPTIONS.find((o) => o.key === k.trim())?.label || k)
                  .filter(Boolean);

          return (
            <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-900">{u.username}</span>
                    {isDefaultAdmin && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        Mặc định
                      </span>
                    )}
                  </div>
                  {u.fullName && <div className="text-xs font-medium text-slate-600">{u.fullName}</div>}
                  <div className="mt-0.5 text-[11px] font-semibold text-slate-500">{roleLabel}</div>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                  }`}
                >
                  {u.isActive ? <CheckCircle2 size={11} /> : <Lock size={11} />}
                  {u.isActive ? "Đang hoạt động" : "Đang khóa"}
                </span>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Quyền truy cập
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {permKeys.map((label) => (
                    <span
                      key={label}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        label === "Toàn quyền hệ thống"
                          ? "bg-rose-50 text-[#C8102E] font-semibold"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                {!isDefaultAdmin && (
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      u.isActive
                        ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    {u.isActive ? <Lock size={13} /> : <Unlock size={13} />}
                    {u.isActive ? "Khóa" : "Mở khóa"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(u)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil size={13} /> Sửa
                </button>
                {!isDefaultAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDelete(u)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                  >
                    <Trash2 size={13} /> Xóa
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Users Table */}
      <div className="hidden lg:block overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Tài khoản</th>
                <th className="px-4 py-3 whitespace-nowrap">Vai trò</th>
                <th className="px-4 py-3 whitespace-nowrap">Quyền truy cập các tab</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Trạng thái</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isDefaultAdmin = u.username === "admin";
                const roleLabel = ROLE_PRESETS[u.role]?.label || u.role;
                const permKeys =
                  u.permissions === "all" || isDefaultAdmin
                    ? ["Toàn quyền hệ thống"]
                    : u.permissions
                        .split(",")
                        .map((k) => PERMISSION_OPTIONS.find((o) => o.key === k.trim())?.label || k)
                        .filter(Boolean);

                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{u.username}</span>
                        {isDefaultAdmin && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            Mặc định
                          </span>
                        )}
                      </div>
                      {u.fullName && <div className="text-xs text-slate-500">{u.fullName}</div>}
                    </td>

                    <td className="px-4 py-3 text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {roleLabel}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {permKeys.map((label) => (
                          <span
                            key={label}
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              label === "Toàn quyền hệ thống"
                                ? "bg-rose-50 text-[#C8102E] font-semibold"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                        }`}
                      >
                        {u.isActive ? <CheckCircle2 size={12} /> : <Lock size={12} />}
                        {u.isActive ? "Đang hoạt động" : "Đang khóa"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {!isDefaultAdmin && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            title={u.isActive ? "Tạm khóa tài khoản" : "Mở khóa tài khoản"}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600"
                          >
                            {u.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Phân quyền / Đổi mật khẩu"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={15} />
                        </button>
                        {!isDefaultAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            title="Xóa tài khoản"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <h2 className="text-base font-bold">
                {form.id ? `Chỉnh sửa tài khoản: ${form.username}` : "Cấp tài khoản đăng nhập mới"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tên đăng nhập (Username) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={form.username === "admin"}
                    value={form.username}
                    onChange={(e) => setForm((p) => ({ ...p, username: e.target.value.toLowerCase() }))}
                    placeholder="vd: ketoan, sales01"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E] disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Họ tên hiển thị</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="VD: Nguyễn Thị Lan (Kế toán)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {form.id ? "Đặt mật khẩu mới (để trống nếu giữ nguyên)" : "Mật khẩu đăng nhập *"}
                  </label>
                  <input
                    type="password"
                    required={!form.id}
                    minLength={form.password ? 6 : undefined}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Ít nhất 6 ký tự"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Xác nhận mật khẩu {form.password ? "*" : ""}
                  </label>
                  <input
                    type="password"
                    required={!form.id || Boolean(form.password)}
                    value={form.confirmPassword}
                    onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Vai trò mẫu</label>
                <select
                  disabled={form.username === "admin"}
                  value={form.role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E] disabled:bg-slate-100"
                >
                  {Object.entries(ROLE_PRESETS).map(([key, item]) => (
                    <option key={key} value={key}>{item.label}</option>
                  ))}
                </select>
              </div>

              {/* Per-tab permissions */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2.5 text-xs font-bold text-slate-800">
                  Phân quyền truy cập từng mục (Tab Sidebar):
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PERMISSION_OPTIONS.map((opt) => {
                    const checked = form.role === "SUPER_ADMIN" || form.perms.includes(opt.key);
                    return (
                      <label
                        key={opt.key}
                        className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? "border-indigo-200 bg-white text-slate-900"
                            : "border-transparent bg-slate-100/60 text-slate-500"
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={form.role === "SUPER_ADMIN"}
                          checked={checked}
                          onChange={() => togglePerm(opt.key)}
                          className="h-4 w-4 rounded border-slate-300 text-[#C8102E] focus:ring-[#C8102E]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60">
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  {form.id ? "Lưu cập nhật" : "Tạo tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOM IN-APP DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200/80">
            <div className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Trash2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900">Xác nhận xóa tài khoản</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Xóa tài khoản <strong>@{deleteTarget.username}</strong>
                    {deleteTarget.fullName ? ` (${deleteTarget.fullName})` : ""}? Người dùng này sẽ không thể đăng nhập nữa.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  const target = deleteTarget;
                  await executeDelete(target);
                  setDeleteTarget(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 size={13} className="animate-spin" />}
                Xóa tài khoản
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
