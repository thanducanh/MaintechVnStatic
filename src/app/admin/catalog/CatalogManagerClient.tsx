// 📍 File: src/app/admin/catalog/CatalogManagerClient.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
    Wrench,
    Plus,
    Search,
    Pencil,
    Trash2,
    Copy,
    FileSignature,
    Lock,
    Globe,
    CheckCircle2,
    X,
    Anchor,
    Factory,
    Warehouse,
} from "lucide-react";
import type { ErpCatalogItem } from "@/lib/erp-catalog";
import type { TechnicalGroupId } from "@/data/technical-catalog";

const GROUP_META: Record<
    TechnicalGroupId,
    { label: string; badgeClass: string; icon: typeof Anchor }
> = {
    PORT: {
        label: "Cảng biển & Container",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
        icon: Anchor,
    },
    FB: {
        label: "Nhà máy F&B & Công nghiệp",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: Factory,
    },
    LIFTING: {
        label: "Nâng hạ & Kho xưởng",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        icon: Warehouse,
    },
};

function formatVnd(val: number) {
    if (!val || val <= 0) return "Báo giá theo khảo sát";
    return `${val.toLocaleString("vi-VN")} đ`;
}

function formatInputVnd(raw: string) {
    const digits = raw.replace(/[^\d]/g, "");
    if (!digits) return "";
    return Number(digits).toLocaleString("vi-VN");
}

interface FormState {
    id: string;
    group: TechnicalGroupId;
    equipmentName: string;
    subsystemName: string;
    brandsText: string;
    serviceTypesText: string;
    oemPartCode: string;
    supplier: string;
    leadTime: string;
    unit: string;
    refPriceText: string;
    laborNorm: string;
    checklistText: string;
    internalNotes: string;
    showOnWeb: boolean;
}

const EMPTY_FORM: FormState = {
    id: "",
    group: "PORT",
    equipmentName: "",
    subsystemName: "",
    brandsText: "",
    serviceTypesText: "Sửa chữa, Thay thế OEM, Bảo trì AMC",
    oemPartCode: "",
    supplier: "OEM / Đại lý chính hãng",
    leadTime: "7–14 ngày",
    unit: "Gói / Hạng mục",
    refPriceText: "",
    laborNorm: "2 kỹ sư / đợt",
    checklistText: "",
    internalNotes: "",
    showOnWeb: true,
};

export default function CatalogManagerClient({
    initialItems,
}: {
    initialItems: ErpCatalogItem[];
}) {
    const [items, setItems] = useState<ErpCatalogItem[]>(initialItems);
    const [groupFilter, setGroupFilter] = useState<"ALL" | TechnicalGroupId>("ALL");
    const [search, setSearch] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<ErpCatalogItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const stats = useMemo(() => {
        return {
            total: items.length,
            port: items.filter((x) => x.group === "PORT").length,
            fb: items.filter((x) => x.group === "FB").length,
            lifting: items.filter((x) => x.group === "LIFTING").length,
            priced: items.filter((x) => x.refPriceVnd > 0).length,
        };
    }, [items]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((item) => {
            if (groupFilter !== "ALL" && item.group !== groupFilter) return false;
            if (!q) return true;
            const hay = [
                item.equipmentName,
                item.subsystemName,
                item.oemPartCode,
                item.supplier,
                item.internalNotes,
                ...item.brands,
                ...item.serviceTypes,
                ...item.checklist,
            ]
                .join(" ")
                .toLowerCase();
            return hay.includes(q);
        });
    }, [items, groupFilter, search]);

    const openCreate = () => {
        setForm({
            ...EMPTY_FORM,
            group: groupFilter === "ALL" ? "PORT" : groupFilter,
        });
        setModalOpen(true);
    };

    const openEdit = (item: ErpCatalogItem) => {
        setForm({
            id: item.id,
            group: item.group,
            equipmentName: item.equipmentName,
            subsystemName: item.subsystemName,
            brandsText: item.brands.join(", "),
            serviceTypesText: item.serviceTypes.join(", "),
            oemPartCode: item.oemPartCode || "",
            supplier: item.supplier || "",
            leadTime: item.leadTime || "",
            unit: item.unit || "Gói / Hạng mục",
            refPriceText: item.refPriceVnd > 0 ? item.refPriceVnd.toLocaleString("vi-VN") : "",
            laborNorm: item.laborNorm || "",
            checklistText: item.checklist.join("\n"),
            internalNotes: item.internalNotes || "",
            showOnWeb: item.showOnWeb !== false,
        });
        setModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.equipmentName.trim() || !form.subsystemName.trim()) {
            toast.error("Vui lòng nhập Tên dòng thiết bị và Cụm linh kiện / hạng mục!");
            return;
        }
        setSaving(true);
        try {
            const res = await fetch("/api/admin/catalog", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: form.id || undefined,
                    group: form.group,
                    equipmentName: form.equipmentName,
                    subsystemName: form.subsystemName,
                    brands: form.brandsText,
                    serviceTypes: form.serviceTypesText,
                    oemPartCode: form.oemPartCode,
                    supplier: form.supplier,
                    leadTime: form.leadTime,
                    unit: form.unit,
                    refPriceVnd: Number(form.refPriceText.replace(/[^\d]/g, "")) || 0,
                    laborNorm: form.laborNorm,
                    checklist: form.checklistText,
                    internalNotes: form.internalNotes,
                    showOnWeb: form.showOnWeb,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                toast.error(data.error || "Không thể lưu hạng mục!");
                return;
            }
            setItems(data.items || []);
            setModalOpen(false);
            toast.success(form.id ? "Đã cập nhật hạng mục kỹ thuật!" : "Đã thêm hạng mục mới vào Kho Kỹ thuật!");
        } catch {
            toast.error("Lỗi kết nối khi lưu Kho Kỹ thuật!");
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            const res = await fetch(
                `/api/admin/catalog?id=${encodeURIComponent(deleteTarget.id)}`,
                { method: "DELETE" }
            );
            const data = await res.json();
            if (!res.ok) {
                toast.error(data.error || "Không thể xóa hạng mục!");
                return;
            }
            setItems(data.items || []);
            setDeleteTarget(null);
            toast.success("Đã xóa hạng mục khỏi Kho Kỹ thuật!");
        } catch {
            toast.error("Lỗi kết nối khi xóa!");
        } finally {
            setDeleting(false);
        }
    };

    const handleCopyQuoteSnippet = (item: ErpCatalogItem) => {
        const lines = [
            `HẠNG MỤC KỸ THUẬT MAINTECH VIETNAM`,
            `- Thiết bị: ${item.equipmentName}`,
            `- Cụm công việc: ${item.subsystemName}`,
            item.brands.length ? `- Hãng hỗ trợ: ${item.brands.join(", ")}` : "",
            item.oemPartCode ? `- Mã phụ tùng tham khảo: ${item.oemPartCode}` : "",
            item.refPriceVnd > 0 ? `- Đơn giá tham khảo: ${formatVnd(item.refPriceVnd)} / ${item.unit}` : "",
            `- Phạm vi chi tiết:`,
            ...item.checklist.map((c) => `  • ${c}`),
        ].filter(Boolean);
        navigator.clipboard
            ?.writeText(lines.join("\n"))
            .then(() => toast.success("Đã copy nội dung báo giá nhanh vào bộ nhớ tạm!"))
            .catch(() => toast.error("Trình duyệt không hỗ trợ copy tự động."));
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C8102E]">
                        <Wrench className="h-3.5 w-3.5" />
                        <span>Kho Kỹ thuật & Linh kiện Nội bộ ERP</span>
                    </div>
                    <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900">
                        Danh mục Thiết bị, Mã Phụ tùng OEM & Định mức Báo giá
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Quản lý chi tiết từng cụm linh kiện Maintech sửa chữa / lắp đặt kèm mã phụ tùng OEM, nguồn cung cấp & đơn giá tham khảo nội bộ (không lộ ra Web công khai).
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C8102E] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#A00D25]"
                >
                    <Plus className="h-4 w-4" />
                    <span>Thêm hạng mục / Linh kiện</span>
                </button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <p className="text-[11px] font-bold uppercase text-slate-500">Tổng hạng mục</p>
                    <p className="mt-1 text-2xl font-black text-slate-900">{stats.total}</p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 shadow-sm">
                    <p className="text-[11px] font-bold uppercase text-sky-700">Cảng biển</p>
                    <p className="mt-1 text-2xl font-black text-sky-900">{stats.port}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
                    <p className="text-[11px] font-bold uppercase text-emerald-700">Nhà máy F&B</p>
                    <p className="mt-1 text-2xl font-black text-emerald-900">{stats.fb}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
                    <p className="text-[11px] font-bold uppercase text-amber-700">Nâng hạ Kho</p>
                    <p className="mt-1 text-2xl font-black text-amber-900">{stats.lifting}</p>
                </div>
                <div className="col-span-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-sm sm:col-span-1">
                    <p className="text-[11px] font-bold uppercase text-indigo-700">Đã có đơn giá</p>
                    <p className="mt-1 text-2xl font-black text-indigo-900">{stats.priced}</p>
                </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
                <div className="flex flex-wrap gap-2">
                    {(["ALL", "PORT", "FB", "LIFTING"] as const).map((key) => {
                        const active = groupFilter === key;
                        const label =
                            key === "ALL" ? "Tất cả ngành" : GROUP_META[key].label;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setGroupFilter(key)}
                                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                                    active
                                        ? "bg-[#0B1221] text-white shadow-sm"
                                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>

                <div className="relative w-full lg:w-80">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm thiết bị, mã OEM, hãng, linh kiện..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#C8102E] focus:bg-white"
                    />
                </div>
            </div>

            {/* Catalog Cards */}
            {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <p className="text-sm font-bold text-slate-700">
                        Không tìm thấy hạng mục kỹ thuật nào phù hợp.
                    </p>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#A00D25]"
                    >
                        <Plus className="h-3.5 w-3.5" /> Thêm hạng mục mới
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {filtered.map((item) => {
                        const meta = GROUP_META[item.group] || GROUP_META.PORT;
                        const Icon = meta.icon;
                        return (
                            <div
                                key={item.id}
                                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
                            >
                                <div>
                                    {/* Top Badges */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                                        >
                                            <Icon className="h-3 w-3" />
                                            {meta.label}
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                                item.showOnWeb
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-slate-100 text-slate-600"
                                            }`}
                                        >
                                            {item.showOnWeb ? (
                                                <>
                                                    <Globe className="h-3 w-3" /> Công khai phạm vi
                                                </>
                                            ) : (
                                                <>
                                                    <Lock className="h-3 w-3" /> Chỉ lưu nội bộ
                                                </>
                                            )}
                                        </span>
                                    </div>

                                    {/* Title */}
                                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                                        {item.equipmentName}
                                    </p>
                                    <h3 className="mt-0.5 text-base font-extrabold text-slate-900">
                                        {item.subsystemName}
                                    </h3>

                                    {/* Brands & Types */}
                                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                                        {item.brands.map((b) => (
                                            <span
                                                key={b}
                                                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                                            >
                                                {b}
                                            </span>
                                        ))}
                                        {item.serviceTypes.map((st) => (
                                            <span
                                                key={st}
                                                className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700"
                                            >
                                                {st}
                                            </span>
                                        ))}
                                    </div>

                                    {/* Internal Confidential Box */}
                                    <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 text-xs">
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase text-amber-800/80">
                                                Đơn giá tham khảo (Nội bộ)
                                            </span>
                                            <span className="font-extrabold text-slate-900">
                                                {formatVnd(item.refPriceVnd)}
                                                {item.refPriceVnd > 0 && item.unit ? ` / ${item.unit}` : ""}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase text-amber-800/80">
                                                Mã phụ tùng OEM
                                            </span>
                                            <span className="font-mono font-bold text-slate-800">
                                                {item.oemPartCode || "— Chưa nhập —"}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase text-amber-800/80">
                                                Nhà cung cấp / Lead time
                                            </span>
                                            <span className="font-medium text-slate-700">
                                                {item.supplier || "OEM"} • {item.leadTime || "Liên hệ"}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase text-amber-800/80">
                                                Định mức nhân công
                                            </span>
                                            <span className="font-medium text-slate-700">
                                                {item.laborNorm || "Theo khảo sát"}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Checklist */}
                                    {item.checklist.length > 0 && (
                                        <ul className="mt-3.5 space-y-1.5">
                                            {item.checklist.map((line, idx) => (
                                                <li
                                                    key={idx}
                                                    className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                                                >
                                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                    <span>{line}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}

                                    {item.internalNotes && (
                                        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] italic text-slate-600">
                                            Ghi chú nội bộ: {item.internalNotes}
                                        </p>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                                    <div className="flex flex-wrap gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(item)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                        >
                                            <Pencil className="h-3.5 w-3.5" /> Sửa
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCopyQuoteSnippet(item)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100"
                                        >
                                            <Copy className="h-3.5 w-3.5" /> Copy báo giá
                                        </button>
                                        <Link
                                            href="/admin/documents"
                                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                                        >
                                            <FileSignature className="h-3.5 w-3.5" /> Tạo HĐ
                                        </Link>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(item)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" /> Xóa
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add / Edit Modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
                    onClick={() => !saving && setModalOpen(false)}
                >
                    <div
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-[#0B1221] px-6 py-4 text-white">
                            <div>
                                <h2 className="text-base font-extrabold">
                                    {form.id
                                        ? "Cập nhật Hạng mục Kỹ thuật & Linh kiện"
                                        : "Thêm Hạng mục Kỹ thuật / Linh kiện mới"}
                                </h2>
                                <p className="text-xs text-slate-300">
                                    Lưu mã phụ tùng OEM, định mức nhân công và đơn giá tham khảo nội bộ
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="space-y-4 p-6">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-700">
                                        Nhóm ngành *
                                    </label>
                                    <select
                                        value={form.group}
                                        onChange={(e) =>
                                            setForm({ ...form, group: e.target.value as TechnicalGroupId })
                                        }
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                    >
                                        <option value="PORT">Cảng biển & Container</option>
                                        <option value="FB">Nhà máy F&B & Công nghiệp</option>
                                        <option value="LIFTING">Nâng hạ & Kho xưởng</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-700">
                                        Phạm vi hiển thị
                                    </label>
                                    <select
                                        value={form.showOnWeb ? "WEB" : "INTERNAL"}
                                        onChange={(e) =>
                                            setForm({ ...form, showOnWeb: e.target.value === "WEB" })
                                        }
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                    >
                                        <option value="WEB">Công khai phạm vi (ẩn giá & mã OEM)</option>
                                        <option value="INTERNAL">Chỉ lưu nội bộ ERP</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-700">
                                        Dòng thiết bị *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.equipmentName}
                                        onChange={(e) =>
                                            setForm({ ...form, equipmentName: e.target.value })
                                        }
                                        placeholder="VD: Cẩu RTG Kalmar / Khung chụp Bromma..."
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-700">
                                        Cụm linh kiện / Hạng mục sửa chữa *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.subsystemName}
                                        onChange={(e) =>
                                            setForm({ ...form, subsystemName: e.target.value })
                                        }
                                        placeholder="VD: Cụm Twistlock & Flipper, Hệ thống thủy lực..."
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-700">
                                        Hãng OEM hỗ trợ (ngăn cách bằng dấu phẩy)
                                    </label>
                                    <input
                                        type="text"
                                        value={form.brandsText}
                                        onChange={(e) =>
                                            setForm({ ...form, brandsText: e.target.value })
                                        }
                                        placeholder="Kalmar, Bromma, PAT-Krüger..."
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-700">
                                        Loại dịch vụ (ngăn cách bằng dấu phẩy)
                                    </label>
                                    <input
                                        type="text"
                                        value={form.serviceTypesText}
                                        onChange={(e) =>
                                            setForm({ ...form, serviceTypesText: e.target.value })
                                        }
                                        placeholder="Đại tu, Thay thế OEM, Lắp đặt mới..."
                                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                    />
                                </div>
                            </div>

                            {/* Confidential Internal Pricing & OEM Part Code */}
                            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                                    Thông tin Nội bộ Mật (Chỉ hiển thị trong ERP)
                                </p>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div>
                                        <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                            Mã phụ tùng OEM (Part No.)
                                        </label>
                                        <input
                                            type="text"
                                            value={form.oemPartCode}
                                            onChange={(e) =>
                                                setForm({ ...form, oemPartCode: e.target.value })
                                            }
                                            placeholder="VD: BRM-TWL-450..."
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-[#C8102E]"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                            Đơn giá tham khảo (VNĐ)
                                        </label>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            value={form.refPriceText}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    refPriceText: formatInputVnd(e.target.value),
                                                })
                                            }
                                            placeholder="VD: 15.000.000"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-[#C8102E]"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                            Đơn vị tính
                                        </label>
                                        <input
                                            type="text"
                                            value={form.unit}
                                            onChange={(e) => setForm({ ...form, unit: e.target.value })}
                                            placeholder="Gói / Bộ / Cụm / Lần"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#C8102E]"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div>
                                        <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                            Nhà cung cấp / Nguồn hàng
                                        </label>
                                        <input
                                            type="text"
                                            value={form.supplier}
                                            onChange={(e) =>
                                                setForm({ ...form, supplier: e.target.value })
                                            }
                                            placeholder="VD: Kalmar Singapore / Rieckermann"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#C8102E]"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                            Thời gian đặt hàng (Lead time)
                                        </label>
                                        <input
                                            type="text"
                                            value={form.leadTime}
                                            onChange={(e) =>
                                                setForm({ ...form, leadTime: e.target.value })
                                            }
                                            placeholder="VD: Có sẵn / 7–14 ngày"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#C8102E]"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-[11px] font-bold text-slate-700">
                                            Định mức nhân công
                                        </label>
                                        <input
                                            type="text"
                                            value={form.laborNorm}
                                            onChange={(e) =>
                                                setForm({ ...form, laborNorm: e.target.value })
                                            }
                                            placeholder="VD: 2 kỹ sư x 1 ngày"
                                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#C8102E]"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-bold text-slate-700">
                                    Checklist chi tiết linh kiện / công việc (mỗi dòng 1 mục)
                                </label>
                                <textarea
                                    rows={5}
                                    value={form.checklistText}
                                    onChange={(e) =>
                                        setForm({ ...form, checklistText: e.target.value })
                                    }
                                    placeholder={"Thay chốt xoay Twistlock và bạc lót...\nCân chỉnh cảm biến tiệm cận khóa/mở...\nKiểm tra áp suất bơm nguồn thủy lực..."}
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-bold text-slate-700">
                                    Ghi chú kỹ thuật / Lưu ý báo giá nội bộ
                                </label>
                                <input
                                    type="text"
                                    value={form.internalNotes}
                                    onChange={(e) =>
                                        setForm({ ...form, internalNotes: e.target.value })
                                    }
                                    placeholder="VD: Đã bao gồm chi phí đi lại nội thành Bình Dương/TP.HCM..."
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#C8102E]"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl bg-[#C8102E] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A00D25] disabled:opacity-60"
                                >
                                    {saving
                                        ? "Đang lưu..."
                                        : form.id
                                        ? "Lưu thay đổi"
                                        : "Thêm vào Kho Kỹ thuật"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Custom In-App Delete Confirmation Modal */}
            {deleteTarget && (
                <div
                    className="fixed inset-0 z-[1010] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
                    onClick={() => !deleting && setDeleteTarget(null)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-extrabold text-slate-900">
                            Xác nhận xóa hạng mục kỹ thuật?
                        </h3>
                        <p className="mt-2 text-sm text-slate-600">
                            Bạn muốn xóa <strong className="text-slate-900">{deleteTarget.subsystemName}</strong> ({deleteTarget.equipmentName}) khỏi Kho Kỹ thuật ERP?
                        </p>
                        <div className="mt-5 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleting}
                                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={confirmDelete}
                                disabled={deleting}
                                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                                {deleting ? "Đang xóa..." : "Xóa hạng mục"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
