"use client";

import { useState, useMemo } from "react";
import toast from "react-hot-toast";
import {
  ClipboardCheck,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  PlayCircle,
  Trophy,
  User,
  ArrowRight,
  Calendar,
  Image as ImageIcon,
  X,
  Lock,
  Trash2,
  Pencil,
  Upload,
  AlertTriangle,
  Loader2,
  Award,
  Sparkles,
  ChevronRight,
} from "lucide-react";

export interface TaskDTO {
  id: number;
  code: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  kpiPoints: number;
  earnedKpiPoints: number;
  assignerId: number | null;
  assignerUsername: string;
  assignerName: string;
  assigneeId: number;
  assigneeUsername: string;
  assigneeName: string;
  assignImages: string[];
  dueDate: string | null;
  acceptedAt: string | null;
  completedAt: string | null;
  resultNotes: string;
  resultImages: string[];
  isOnTime: boolean | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskUserDTO {
  id: number;
  username: string;
  fullName: string;
  role: string;
}

interface CurrentUserProp {
  id: number;
  username: string;
  fullName: string;
  role: string;
  isManager: boolean;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(startIso?: string | null, endIso?: string | null): string | null {
  if (!startIso || !endIso) return null;
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (ms < 0) return null;
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins} phút`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return remMins > 0 ? `${hrs} giờ ${remMins} phút` : `${hrs} giờ`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0 ? `${days} ngày ${remHrs} giờ` : `${days} ngày`;
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getCurrentMonthStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File không phải hình ảnh hợp lệ"));
      img.onload = () => {
        const maxDim = 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const PRIORITY_STYLES: Record<string, string> = {
  "Khẩn cấp": "bg-red-100 text-red-700 border-red-200",
  "Cao": "bg-amber-100 text-amber-800 border-amber-200",
  "Trung bình": "bg-blue-50 text-blue-700 border-blue-200",
  "Thấp": "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_STYLES: Record<string, string> = {
  "Mới giao": "bg-amber-50 text-amber-700 border-amber-200",
  "Đang thực hiện": "bg-blue-50 text-blue-700 border-blue-200",
  "Hoàn thành": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Hủy": "bg-slate-100 text-slate-500 border-slate-200",
};

export default function TasksManagerClient({
  initialTasks,
  users,
  currentUser,
}: {
  initialTasks: TaskDTO[];
  users: TaskUserDTO[];
  currentUser: CurrentUserProp;
}) {
  const [tasks, setTasks] = useState<TaskDTO[]>(initialTasks);
  const [activeTab, setActiveTab] = useState<"tasks" | "kpi">("tasks");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [kpiMonth, setKpiMonth] = useState<string>(getCurrentMonthStr());

  // Lightbox image preview & Detail Modal
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [viewingTaskId, setViewingTaskId] = useState<number | null>(null);
  const viewingTask = useMemo(
    () => (viewingTaskId ? tasks.find((x) => x.id === viewingTaskId) || null : null),
    [tasks, viewingTaskId]
  );

  // Create / Edit Task Modal (Manager)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDTO | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAssigneeId, setFormAssigneeId] = useState<string>(
    users[0]?.id ? String(users[0].id) : ""
  );
  const [formPriority, setFormPriority] = useState("Trung bình");
  const [formKpiPoints, setFormKpiPoints] = useState("10");
  const [formDueDate, setFormDueDate] = useState("");
  const [formAssignImages, setFormAssignImages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Complete Task Modal (Staff / Assignee)
  const [completingTask, setCompletingTask] = useState<TaskDTO | null>(null);
  const [resultNotes, setResultNotes] = useState("");
  const [resultImages, setResultImages] = useState<string[]>([]);
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormTitle("");
    setFormDesc("");
    const nonAdminUser = users.find((u) => u.username !== "admin") || users[0];
    setFormAssigneeId(nonAdminUser ? String(nonAdminUser.id) : "");
    setFormPriority("Trung bình");
    setFormKpiPoints("10");
    // Default due date: tomorrow 17:00
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(17, 0, 0, 0);
    setFormDueDate(toDatetimeLocalValue(tomorrow.toISOString()));
    setFormAssignImages([]);
    setShowCreateModal(true);
  };

  const openEditModal = (t: TaskDTO) => {
    setEditingTask(t);
    setFormTitle(t.title);
    setFormDesc(t.description);
    setFormAssigneeId(String(t.assigneeId));
    setFormPriority(t.priority);
    setFormKpiPoints(String(t.kpiPoints));
    setFormDueDate(toDatetimeLocalValue(t.dueDate));
    setFormAssignImages(t.assignImages);
    setShowCreateModal(true);
  };

  const openCompleteModal = (t: TaskDTO) => {
    setCompletingTask(t);
    setResultNotes("");
    setResultImages([]);
  };

  const handleImagePick = async (
    files: FileList | null,
    target: "assign" | "result"
  ) => {
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    try {
      const currentList = target === "assign" ? formAssignImages : resultImages;
      const remaining = Math.max(0, 6 - currentList.length);
      if (remaining === 0) {
        toast.error("Tối đa 6 hình ảnh cho mỗi mục!");
        return;
      }
      const picked = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(picked.map((f) => compressImageFile(f)));
      if (target === "assign") {
        setFormAssignImages((prev) => [...prev, ...compressed]);
      } else {
        setResultImages((prev) => [...prev, ...compressed]);
      }
      toast.success(`Đã thêm ${compressed.length} ảnh`);
    } catch (err: any) {
      toast.error(err?.message || "Lỗi xử lý ảnh");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast.error("Vui lòng nhập tiêu đề công việc!");
      return;
    }
    if (!formAssigneeId) {
      toast.error("Vui lòng chọn nhân sự tiếp nhận!");
      return;
    }
    setSubmitting(true);
    try {
      const isEdit = Boolean(editingTask);
      const res = await fetch("/api/admin/tasks", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                id: editingTask!.id,
                action: "update",
                title: formTitle.trim(),
                description: formDesc.trim(),
                assigneeId: Number(formAssigneeId),
                priority: formPriority,
                kpiPoints: Number(formKpiPoints) || 10,
                dueDate: formDueDate ? new Date(formDueDate).toISOString() : null,
                assignImages: formAssignImages,
              }
            : {
                title: formTitle.trim(),
                description: formDesc.trim(),
                assigneeId: Number(formAssigneeId),
                priority: formPriority,
                kpiPoints: Number(formKpiPoints) || 10,
                dueDate: formDueDate ? new Date(formDueDate).toISOString() : null,
                assignImages: formAssignImages,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu công việc thất bại");

      if (isEdit) {
        setTasks((prev) => prev.map((x) => (x.id === data.task.id ? data.task : x)));
        toast.success(`Đã cập nhật ${data.task.code}`);
      } else {
        setTasks((prev) => [data.task, ...prev]);
        toast.success(`Đã giao công việc ${data.task.code} cho ${data.task.assigneeName}!`);
      }
      setShowCreateModal(false);
    } catch (err: any) {
      toast.error(err?.message || "Có lỗi xảy ra");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptTask = async (t: TaskDTO) => {
    setBusyTaskId(t.id);
    try {
      const res = await fetch("/api/admin/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: t.id, action: "accept" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tiếp nhận");
      setTasks((prev) => prev.map((x) => (x.id === data.task.id ? data.task : x)));
      toast.success(`Đã tiếp nhận ${t.code} lúc ${formatDateTime(data.task.acceptedAt)}`);
    } catch (err: any) {
      toast.error(err?.message || "Lỗi tiếp nhận công việc");
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCompleteTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingTask) return;
    if (!resultNotes.trim()) {
      toast.error("Vui lòng ghi rõ kết quả thực hiện trước khi chốt hoàn thành!");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: completingTask.id,
          action: "complete",
          resultNotes: resultNotes.trim(),
          resultImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể chốt hoàn thành");
      setTasks((prev) => prev.map((x) => (x.id === data.task.id ? data.task : x)));
      const onTimeText = data.task.isOnTime ? "Đúng hạn (100% KPI)" : "Trễ hạn (70% KPI)";
      toast.success(
        `Đã chốt hoàn thành ${data.task.code} • +${data.task.earnedKpiPoints} điểm KPI (${onTimeText})`
      );
      setCompletingTask(null);
    } catch (err: any) {
      toast.error(err?.message || "Lỗi chốt hoàn thành");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (t: TaskDTO) => {
    if (!window.confirm(`Xóa vĩnh viễn công việc ${t.code} – "${t.title}"?`)) return;
    setBusyTaskId(t.id);
    try {
      const res = await fetch(`/api/admin/tasks?id=${t.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      setTasks((prev) => prev.filter((x) => x.id !== t.id));
      toast.success(`Đã xóa ${t.code}`);
    } catch (err: any) {
      toast.error(err?.message || "Lỗi xóa công việc");
    } finally {
      setBusyTaskId(null);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (assigneeFilter !== "ALL" && String(t.assigneeId) !== assigneeFilter) return false;
      if (monthFilter !== "ALL") {
        const taskMonth = t.createdAt.slice(0, 7);
        if (taskMonth !== monthFilter) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          t.code.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.assigneeName.toLowerCase().includes(q) ||
          t.assignerName.toLowerCase().includes(q) ||
          t.resultNotes.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, assigneeFilter, monthFilter, search]);

  const summary = useMemo(() => {
    const active = tasks.filter((t) => t.status !== "Hủy");
    const pending = active.filter((t) => t.status === "Mới giao").length;
    const inProgress = active.filter((t) => t.status === "Đang thực hiện").length;
    const completed = active.filter((t) => t.status === "Hoàn thành");
    const onTime = completed.filter((t) => t.isOnTime !== false).length;
    const late = completed.filter((t) => t.isOnTime === false).length;
    const earnedPoints = completed.reduce((acc, t) => acc + t.earnedKpiPoints, 0);
    const totalPoints = active.reduce((acc, t) => acc + t.kpiPoints, 0);
    return {
      total: active.length,
      pending,
      inProgress,
      completedCount: completed.length,
      onTime,
      late,
      earnedPoints: Math.round(earnedPoints * 10) / 10,
      totalPoints: Math.round(totalPoints * 10) / 10,
    };
  }, [tasks]);

  // Monthly Staff KPI Leaderboard
  const kpiRows = useMemo(() => {
    const scopedTasks = tasks.filter((t) => {
      if (t.status === "Hủy") return false;
      if (kpiMonth !== "ALL") {
        const refMonth = (t.completedAt || t.createdAt).slice(0, 7);
        if (refMonth !== kpiMonth) return false;
      }
      return true;
    });

    const map = new Map<
      number,
      {
        userId: number;
        username: string;
        fullName: string;
        totalAssigned: number;
        pending: number;
        inProgress: number;
        completed: number;
        onTime: number;
        late: number;
        totalPoints: number;
        earnedPoints: number;
        totalDurationMs: number;
        durationCount: number;
      }
    >();

    // Seed with active users for managers so even 0-task staff appear if desired, or only users with tasks + active staff
    if (currentUser.isManager) {
      for (const u of users) {
        map.set(u.id, {
          userId: u.id,
          username: u.username,
          fullName: u.fullName,
          totalAssigned: 0,
          pending: 0,
          inProgress: 0,
          completed: 0,
          onTime: 0,
          late: 0,
          totalPoints: 0,
          earnedPoints: 0,
          totalDurationMs: 0,
          durationCount: 0,
        });
      }
    }

    for (const t of scopedTasks) {
      if (!map.has(t.assigneeId)) {
        map.set(t.assigneeId, {
          userId: t.assigneeId,
          username: t.assigneeUsername,
          fullName: t.assigneeName,
          totalAssigned: 0,
          pending: 0,
          inProgress: 0,
          completed: 0,
          onTime: 0,
          late: 0,
          totalPoints: 0,
          earnedPoints: 0,
          totalDurationMs: 0,
          durationCount: 0,
        });
      }
      const row = map.get(t.assigneeId)!;
      row.totalAssigned += 1;
      row.totalPoints += t.kpiPoints;
      if (t.status === "Mới giao") row.pending += 1;
      if (t.status === "Đang thực hiện") row.inProgress += 1;
      if (t.status === "Hoàn thành") {
        row.completed += 1;
        row.earnedPoints += t.earnedKpiPoints;
        if (t.isOnTime === false) row.late += 1;
        else row.onTime += 1;
        if (t.acceptedAt && t.completedAt) {
          const diff = new Date(t.completedAt).getTime() - new Date(t.acceptedAt).getTime();
          if (diff >= 0) {
            row.totalDurationMs += diff;
            row.durationCount += 1;
          }
        }
      }
    }

    return Array.from(map.values())
      .filter((r) => r.totalAssigned > 0 || !currentUser.isManager || r.username !== "admin")
      .sort((a, b) => b.earnedPoints - a.earnedPoints || b.completed - a.completed);
  }, [tasks, users, kpiMonth, currentUser.isManager]);

  const canActOnTask = (t: TaskDTO) => {
    const isAssignee =
      (currentUser.id > 0 && currentUser.id === t.assigneeId) ||
      currentUser.username === t.assigneeUsername;
    return isAssignee || currentUser.isManager;
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-[#c8102e] flex items-center justify-center shrink-0">
            <ClipboardCheck size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Quản lý Công việc & Tính KPI Nhân sự
            </h1>
            <p className="text-xs text-slate-500">
              {currentUser.isManager
                ? "Ban Giám đốc tạo & bàn giao công việc, theo dõi thời gian tiếp nhận – hoàn thành và đánh giá KPI nhân sự."
                : "Danh sách công việc được bàn giao cho bạn. Bấm Tiếp nhận khi bắt đầu và báo cáo Kết quả + ảnh để chốt KPI."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {currentUser.isManager && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#c8102e] hover:bg-[#a60d26] text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Plus size={16} />
              Giao công việc mới
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Tổng công việc
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{summary.total}</span>
            <span className="text-xs text-slate-500">tác vụ</span>
          </div>
        </div>

        <div className="bg-white border border-amber-200/80 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
            Chờ tiếp nhận
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-amber-600">{summary.pending}</span>
            <span className="text-xs text-slate-500">mới giao</span>
          </div>
        </div>

        <div className="bg-white border border-blue-200/80 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
            Đang thực hiện
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-blue-600">{summary.inProgress}</span>
            <span className="text-xs text-slate-500">đã tiếp nhận</span>
          </div>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
            Hoàn thành & KPI
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-600">
              {summary.completedCount}
            </span>
            <span className="text-xs text-emerald-700 font-medium">
              ({summary.onTime} đúng hạn{summary.late > 0 ? `, ${summary.late} trễ` : ""})
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Điểm KPI: <strong className="text-slate-800">{summary.earnedPoints}</strong> / {summary.totalPoints} đ
          </div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("tasks")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "tasks"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <ClipboardCheck size={16} />
            Danh sách Công việc
            <span
              className={`px-1.5 py-0.5 text-[11px] rounded-full ${
                activeTab === "tasks" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {summary.pending + summary.inProgress}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("kpi")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              activeTab === "kpi"
                ? "bg-[#c8102e] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Trophy size={16} />
            Bảng tính KPI Nhân sự
          </button>
        </div>

        {activeTab === "kpi" && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Kỳ đánh giá:</span>
            <input
              type="month"
              value={kpiMonth === "ALL" ? "" : kpiMonth}
              onChange={(e) => setKpiMonth(e.target.value || "ALL")}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
            <button
              onClick={() => setKpiMonth("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                kpiMonth === "ALL"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              }`}
            >
              Tất cả thời gian
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: TASK LIST */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã CV, tiêu đề, nhân sự, nội dung kết quả..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-[#c8102e]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Mới giao">Chờ tiếp nhận (Mới giao)</option>
              <option value="Đang thực hiện">Đang thực hiện</option>
              <option value="Hoàn thành">Đã hoàn thành</option>
              <option value="Hủy">Đã hủy</option>
            </select>

            {currentUser.isManager && (
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700"
              >
                <option value="ALL">Tất cả nhân sự</option>
                {users.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.fullName} (@{u.username})
                  </option>
                ))}
              </select>
            )}

            <input
              type="month"
              value={monthFilter === "ALL" ? "" : monthFilter}
              onChange={(e) => setMonthFilter(e.target.value || "ALL")}
              title="Lọc theo tháng giao việc"
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-700"
            />
            {monthFilter !== "ALL" && (
              <button
                onClick={() => setMonthFilter("ALL")}
                className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Bỏ lọc tháng
              </button>
            )}
          </div>

          {/* Tasks Cards */}
          {filteredTasks.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center">
              <ClipboardCheck size={36} className="mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                Chưa có công việc nào phù hợp bộ lọc
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {currentUser.isManager
                  ? 'Bấm "Giao công việc mới" ở góc trên để tạo task và phân công cho nhân sự.'
                  : "Khi Ban Giám đốc bàn giao công việc, danh sách sẽ hiển thị ngay tại đây."}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm divide-y divide-slate-100 overflow-hidden">
              {filteredTasks.map((t) => {
                const isOverdue =
                  t.dueDate &&
                  t.status !== "Hoàn thành" &&
                  t.status !== "Hủy" &&
                  new Date(t.dueDate).getTime() < Date.now();
                const duration = formatDuration(t.acceptedAt || t.createdAt, t.completedAt);
                const actionable = canActOnTask(t);
                const totalImages = t.assignImages.length + t.resultImages.length;

                return (
                  <div
                    key={t.id}
                    onClick={() => setViewingTaskId(t.id)}
                    className={`px-4 py-3 hover:bg-slate-50/90 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      isOverdue ? "bg-red-50/20" : ""
                    }`}
                  >
                    {/* Left: Main summary (2 compact lines) */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[11px] font-mono font-bold shrink-0">
                          {t.code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-semibold shrink-0 ${
                            STATUS_STYLES[t.status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {t.status}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold shrink-0 ${
                            PRIORITY_STYLES[t.priority] || "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {t.priority}
                        </span>
                        {isOverdue && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[11px] font-bold shrink-0">
                            <AlertTriangle size={11} /> Quá hạn
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {t.title}
                        </h3>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <span>{t.assignerName}</span>
                          <ArrowRight size={11} className="text-slate-400" />
                          <span className="text-[#c8102e] font-semibold">{t.assigneeName}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} className="text-slate-400" />
                          {t.status === "Hoàn thành" ? (
                            <>
                              Xong: <strong className="text-emerald-700">{formatDateTime(t.completedAt)}</strong>
                              {duration && <span className="text-slate-400">({duration})</span>}
                            </>
                          ) : t.dueDate ? (
                            <>
                              Hạn:{" "}
                              <strong className={isOverdue ? "text-red-600" : "text-slate-700"}>
                                {formatDateTime(t.dueDate)}
                              </strong>
                            </>
                          ) : (
                            <>Giao: {formatDateTime(t.createdAt)}</>
                          )}
                        </span>
                        {totalImages > 0 && (
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <ImageIcon size={11} /> {totalImages} ảnh
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: KPI pill + Quick action + View detail chevron */}
                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold ${
                          t.status === "Hoàn thành"
                            ? t.isOnTime === false
                              ? "bg-amber-50 border-amber-200 text-amber-800"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-indigo-50 border-indigo-200 text-indigo-700"
                        }`}
                      >
                        <Award size={12} />
                        {t.status === "Hoàn thành"
                          ? `${t.earnedKpiPoints}/${t.kpiPoints}đ`
                          : `${t.kpiPoints}đ`}
                      </span>

                      {actionable && t.status === "Mới giao" && (
                        <button
                          onClick={() => handleAcceptTask(t)}
                          disabled={busyTaskId === t.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
                        >
                          {busyTaskId === t.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <PlayCircle size={12} />
                          )}
                          Tiếp nhận
                        </button>
                      )}

                      {actionable && t.status === "Đang thực hiện" && (
                        <button
                          onClick={() => openCompleteModal(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                        >
                          <CheckCircle2 size={12} />
                          Chốt xong
                        </button>
                      )}

                      <button
                        onClick={() => setViewingTaskId(t.id)}
                        title="Xem chi tiết công việc"
                        className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                      >
                        Chi tiết
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STAFF KPI LEADERBOARD */}
      {activeTab === "kpi" && (
        <div className="space-y-4">
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-indigo-900">
            <Sparkles size={16} className="text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <strong>Quy tắc tính điểm KPI tự động:</strong> Mỗi công việc khi giao được gắn{" "}
              <strong>Điểm KPI</strong> theo độ khó. Nhân sự bấm <strong>Tiếp nhận</strong> (ghi
              nhận giờ bắt đầu) → báo cáo <strong>Kết quả + Hình ảnh</strong> → bấm{" "}
              <strong>Hoàn thành</strong> để chốt. Hoàn thành <strong>đúng hạn = 100% điểm KPI</strong>;
              hoàn thành <strong>trễ hạn = 70% điểm KPI</strong>; chưa xong = 0 điểm.
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-center w-14">Hạng</th>
                    <th className="px-4 py-3">Nhân sự</th>
                    <th className="px-3 py-3 text-center">Tổng giao</th>
                    <th className="px-3 py-3 text-center">Chờ / Đang làm</th>
                    <th className="px-3 py-3 text-center">Hoàn thành</th>
                    <th className="px-3 py-3 text-center">Đúng hạn</th>
                    <th className="px-3 py-3 text-center">Trễ hạn</th>
                    <th className="px-4 py-3">Tỷ lệ hoàn thành</th>
                    <th className="px-3 py-3 text-center">TB xử lý</th>
                    <th className="px-4 py-3 text-right">Điểm KPI đạt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kpiRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-slate-500 text-sm">
                        Chưa có dữ liệu công việc trong kỳ đã chọn.
                      </td>
                    </tr>
                  ) : (
                    kpiRows.map((row, idx) => {
                      const completionRate =
                        row.totalAssigned > 0
                          ? Math.round((row.completed / row.totalAssigned) * 100)
                          : 0;
                      const onTimeRate =
                        row.completed > 0
                          ? Math.round((row.onTime / row.completed) * 100)
                          : 0;
                      const avgHrs =
                        row.durationCount > 0
                          ? Math.round((row.totalDurationMs / row.durationCount / 3600000) * 10) / 10
                          : null;

                      return (
                        <tr key={row.userId} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 text-center font-bold">
                            {idx === 0 && row.earnedPoints > 0 ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-700">
                                🥇
                              </span>
                            ) : idx === 1 && row.earnedPoints > 0 ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 text-slate-700">
                                🥈
                              </span>
                            ) : idx === 2 && row.earnedPoints > 0 ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 text-orange-700">
                                🥉
                              </span>
                            ) : (
                              <span className="text-slate-400">#{idx + 1}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <User size={14} className="text-slate-400" />
                              {row.fullName}
                            </div>
                            <div className="text-xs text-slate-400">@{row.username}</div>
                          </td>
                          <td className="px-3 py-3 text-center font-semibold text-slate-800">
                            {row.totalAssigned}
                          </td>
                          <td className="px-3 py-3 text-center text-xs text-slate-600">
                            {row.pending} / {row.inProgress}
                          </td>
                          <td className="px-3 py-3 text-center font-bold text-emerald-700">
                            {row.completed}
                          </td>
                          <td className="px-3 py-3 text-center font-semibold text-emerald-600">
                            {row.onTime}
                            {row.completed > 0 && (
                              <span className="block text-[10px] text-slate-400">
                                ({onTimeRate}%)
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center font-semibold text-amber-600">
                            {row.late}
                          </td>
                          <td className="px-4 py-3 min-w-[140px]">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full transition-all"
                                  style={{ width: `${completionRate}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-700 w-9 text-right">
                                {completionRate}%
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-center text-xs text-slate-600">
                            {avgHrs !== null ? `${avgHrs} giờ` : "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-base font-extrabold text-[#c8102e]">
                              {Math.round(row.earnedPoints * 10) / 10}
                            </span>
                            <span className="text-xs text-slate-400">
                              {" "}
                              / {Math.round(row.totalPoints * 10) / 10} đ
                            </span>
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

      {/* MODAL 1: CREATE / EDIT TASK (MANAGER) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
              <h2 className="text-base font-bold text-slate-900">
                {editingTask ? `Chỉnh sửa ${editingTask.code}` : "Tạo & Bàn giao Công việc mới"}
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tiêu đề công việc <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="VD: Kiểm tra bảo dưỡng định kỳ cẩu RTG số 03 tại Cảng Cát Lái"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-[#c8102e]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Bàn giao cho nhân sự (User) <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formAssigneeId}
                    onChange={(e) => setFormAssigneeId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">-- Chọn nhân sự --</option>
                    {users.map((u) => (
                      <option key={u.id} value={String(u.id)}>
                        {u.fullName} (@{u.username}) – {u.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hạn hoàn thành (Deadline)
                  </label>
                  <input
                    type="datetime-local"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mức độ ưu tiên
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Thấp">Thấp</option>
                    <option value="Trung bình">Trung bình</option>
                    <option value="Cao">Cao</option>
                    <option value="Khẩn cấp">Khẩn cấp</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Điểm KPI định mức
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={1}
                    value={formKpiPoints}
                    onChange={(e) => setFormKpiPoints(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nội dung / Yêu cầu chi tiết
                </label>
                <textarea
                  rows={4}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Ghi rõ yêu cầu công việc, địa điểm, thiết bị, tiêu chuẩn nghiệm thu..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-[#c8102e]"
                />
              </div>

              {/* Assign Images Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Hình ảnh đính kèm (nếu cần, tối đa 6 ảnh)
                </label>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-slate-300 hover:border-[#c8102e] bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                  {uploadingImg ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  Chọn hình ảnh từ máy / điện thoại
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleImagePick(e.target.files, "assign")}
                  />
                </label>
                {formAssignImages.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {formAssignImages.map((img, i) => (
                      <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200">
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setFormAssignImages((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImg}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#c8102e] hover:bg-[#a60d26] text-white text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  {editingTask ? "Lưu thay đổi" : "Giao công việc ngay"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: COMPLETE TASK & LOCK RESULT (STAFF) */}
      {completingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Báo cáo Kết quả & Chốt Hoàn thành
                </h2>
                <p className="text-xs text-slate-500">
                  {completingTask.code} – {completingTask.title}
                </p>
              </div>
              <button
                onClick={() => setCompletingTask(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCompleteTask} className="p-5 space-y-4">
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                <Lock size={14} className="shrink-0 mt-0.5 text-amber-700" />
                <div>
                  Sau khi bấm <strong>Chốt Hoàn thành</strong>, hệ thống sẽ tự động ghi nhận{" "}
                  <strong>thời gian hoàn thành</strong>, tính <strong>điểm KPI</strong> và{" "}
                  <strong>khóa kết quả</strong> (nhân sự không thể sửa lại).
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nội dung kết quả thực hiện <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={resultNotes}
                  onChange={(e) => setResultNotes(e.target.value)}
                  placeholder="Mô tả công việc đã xử lý, tình trạng thiết bị sau nghiệm thu, ghi chú bàn giao..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Hình ảnh nghiệm thu / kết quả (nếu cần, tối đa 6 ảnh)
                </label>
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-dashed border-emerald-300 hover:border-emerald-600 bg-emerald-50/50 text-xs font-semibold text-emerald-800 cursor-pointer">
                  {uploadingImg ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  Chụp / Chọn ảnh kết quả
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleImagePick(e.target.files, "result")}
                  />
                </label>
                {resultImages.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {resultImages.map((img, i) => (
                      <div
                        key={i}
                        className="relative w-20 h-20 rounded-lg overflow-hidden border border-emerald-200"
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setResultImages((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompletingTask(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImg}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  Chốt Hoàn thành
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: TASK DETAIL POPUP */}
      {viewingTask && (() => {
        const t = viewingTask;
        const isOverdue =
          t.dueDate &&
          t.status !== "Hoàn thành" &&
          t.status !== "Hủy" &&
          new Date(t.dueDate).getTime() < Date.now();
        const duration = formatDuration(t.acceptedAt || t.createdAt, t.completedAt);
        const actionable = canActOnTask(t);

        return (
          <div
            onClick={() => setViewingTaskId(null)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-xs font-mono font-bold">
                      {t.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                        STATUS_STYLES[t.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {t.status}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                        PRIORITY_STYLES[t.priority] || "bg-slate-100 text-slate-600"
                      }`}
                    >
                      Ưu tiên: {t.priority}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                      <Award size={12} />
                      {t.status === "Hoàn thành"
                        ? `${t.earnedKpiPoints}/${t.kpiPoints} điểm KPI`
                        : `${t.kpiPoints} điểm KPI`}
                    </span>
                    {t.status === "Hoàn thành" && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${
                          t.isOnTime === false
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {t.isOnTime === false ? "⚠ Trễ hạn (70%)" : "✓ Đúng hạn (100%)"}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{t.title}</h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {currentUser.isManager && (
                    <>
                      <button
                        onClick={() => {
                          setViewingTaskId(null);
                          openEditModal(t);
                        }}
                        title="Chỉnh sửa"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={async () => {
                          await handleDeleteTask(t);
                          setViewingTaskId(null);
                        }}
                        disabled={busyTaskId === t.id}
                        title="Xóa"
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setViewingTaskId(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-4">
                {t.description && (
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1">
                      Nội dung yêu cầu
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                      {t.description}
                    </p>
                  </div>
                )}

                {t.assignImages.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <ImageIcon size={12} /> Hình ảnh đính kèm khi giao ({t.assignImages.length})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {t.assignImages.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setLightboxUrl(img)}
                          className="w-20 h-20 rounded-lg overflow-hidden border border-slate-200 hover:ring-2 hover:ring-[#c8102e] transition cursor-pointer"
                        >
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5-box audit trail */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 sm:col-span-2">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      Người giao → Người tiếp nhận
                    </div>
                    <div className="mt-0.5 font-semibold text-slate-800 flex items-center gap-1.5">
                      <span>{t.assignerName}</span>
                      <ArrowRight size={12} className="text-slate-400" />
                      <span className="text-[#c8102e]">{t.assigneeName}</span>
                      <span className="text-slate-400 font-normal">(@{t.assigneeUsername})</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      Thời gian giao
                    </div>
                    <div className="mt-0.5 font-medium text-slate-700">
                      {formatDateTime(t.createdAt)}
                    </div>
                  </div>

                  <div
                    className={`rounded-lg px-3 py-2 border ${
                      isOverdue ? "bg-red-50 border-red-200" : "bg-slate-50 border-slate-100"
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      Hạn hoàn thành
                    </div>
                    <div className={`mt-0.5 font-semibold ${isOverdue ? "text-red-700" : "text-slate-700"}`}>
                      {t.dueDate ? formatDateTime(t.dueDate) : "Không giới hạn"}
                    </div>
                  </div>

                  <div className="bg-blue-50/60 rounded-lg px-3 py-2 border border-blue-100">
                    <div className="text-[10px] font-semibold text-blue-600 uppercase">
                      Thời gian tiếp nhận
                    </div>
                    <div className="mt-0.5 font-semibold text-blue-900">
                      {t.acceptedAt ? formatDateTime(t.acceptedAt) : "Chưa tiếp nhận"}
                    </div>
                  </div>

                  <div className="bg-emerald-50/60 rounded-lg px-3 py-2 border border-emerald-100">
                    <div className="text-[10px] font-semibold text-emerald-700 uppercase">
                      Thời gian hoàn thành
                    </div>
                    <div className="mt-0.5 font-semibold text-emerald-900">
                      {t.completedAt ? formatDateTime(t.completedAt) : "Chưa hoàn thành"}
                      {duration && (
                        <span className="ml-1.5 text-[11px] font-normal text-emerald-700">
                          ({duration})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Locked Completion Result */}
                {t.status === "Hoàn thành" && (
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                        <Lock size={13} />
                        KẾT QUẢ THỰC HIỆN (ĐÃ CHỐT)
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        Chốt lúc {formatDateTime(t.completedAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                      {t.resultNotes}
                    </p>
                    {t.resultImages.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {t.resultImages.map((img, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setLightboxUrl(img)}
                            className="w-20 h-20 rounded-lg overflow-hidden border border-emerald-300 hover:ring-2 hover:ring-emerald-600 transition cursor-pointer"
                          >
                            <img src={img} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setViewingTaskId(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Đóng
                  </button>
                  {actionable && t.status === "Mới giao" && (
                    <button
                      onClick={() => handleAcceptTask(t)}
                      disabled={busyTaskId === t.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {busyTaskId === t.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <PlayCircle size={14} />
                      )}
                      Tiếp nhận công việc
                    </button>
                  )}
                  {actionable && t.status === "Đang thực hiện" && (
                    <button
                      onClick={() => {
                        setViewingTaskId(null);
                        openCompleteModal(t);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      Ghi kết quả & Chốt hoàn thành
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* LIGHTBOX VIEWER */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X size={22} />
          </button>
          <img
            src={lightboxUrl}
            alt="Xem ảnh phóng to"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
