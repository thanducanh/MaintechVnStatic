// 📍 File: src/components/TechnicalBreakdownMatrix.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
    Search,
    Wrench,
    CheckCircle2,
    Phone,
    FileDown,
    ChevronRight,
    Anchor,
    Factory,
    Warehouse,
    X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
    technicalCatalog,
    type TechnicalGroupId,
    type EquipmentLine,
} from "@/data/technical-catalog";

interface Props {
    defaultGroup?: TechnicalGroupId;
    compact?: boolean;
}

const groupIcons: Record<TechnicalGroupId, typeof Anchor> = {
    PORT: Anchor,
    FB: Factory,
    LIFTING: Warehouse,
};

export default function TechnicalBreakdownMatrix({
    defaultGroup = "PORT",
    compact = false,
}: Props) {
    const { language } = useLanguage();
    const isVN = language === "VN";

    const [activeGroupId, setActiveGroupId] = useState<TechnicalGroupId>(defaultGroup);
    const [selectedEqId, setSelectedEqId] = useState<string>("");
    const [query, setQuery] = useState("");

    const trimmedQuery = query.trim().toLowerCase();

    // Khi người dùng gõ từ khóa (VD: Bromma, Krones, PLC, Hänel...), tìm xuyên suốt cả 3 nhóm ngành
    const searchResults = useMemo(() => {
        if (!trimmedQuery) return null;
        const matches: { groupLabel: string; equipment: EquipmentLine }[] = [];
        for (const group of technicalCatalog) {
            for (const eq of group.equipments) {
                const haystack = [
                    eq.name_vi,
                    eq.name_en,
                    eq.shortDesc_vi,
                    eq.shortDesc_en,
                    ...eq.brands,
                    ...eq.subsystems.flatMap((s) => [
                        s.name_vi,
                        s.name_en,
                        ...s.items_vi,
                        ...s.items_en,
                    ]),
                ]
                    .join(" ")
                    .toLowerCase();
                if (haystack.includes(trimmedQuery)) {
                    matches.push({
                        groupLabel: isVN ? group.label_vi : group.label_en,
                        equipment: eq,
                    });
                }
            }
        }
        return matches;
    }, [trimmedQuery, isVN]);

    const currentGroup =
        technicalCatalog.find((g) => g.id === activeGroupId) || technicalCatalog[0];

    const activeEquipment: EquipmentLine =
        currentGroup.equipments.find((e) => e.id === selectedEqId) ||
        currentGroup.equipments[0];

    const handleGroupChange = (id: TechnicalGroupId) => {
        setActiveGroupId(id);
        setSelectedEqId("");
        setQuery("");
    };

    return (
        <section
            id="technical-matrix"
            className={`w-full border-t border-slate-200 bg-[#F8FAFC] text-slate-900 ${
                compact ? "rounded-2xl border p-6 sm:p-8" : "py-16 md:py-20"
            }`}
        >
            <div className={compact ? "w-full" : "mx-auto max-w-7xl px-6 md:px-10"}>
                {/* Section Header */}
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#C8102E]/25 bg-rose-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C8102E]">
                            <Wrench className="h-3.5 w-3.5" />
                            {isVN
                                ? "MỔ XẺ NĂNG LỰC KỸ THUẬT & LINH KIỆN"
                                : "TECHNICAL CAPABILITY & COMPONENT MATRIX"}
                        </span>
                        <h2
                            className={`mt-3 font-black tracking-tight text-slate-900 ${
                                compact ? "text-2xl sm:text-3xl" : "text-3xl md:text-4xl"
                            }`}
                        >
                            {isVN
                                ? "Chi tiết Thiết bị & Cụm Linh kiện Sửa chữa / Lắp đặt"
                                : "Detailed Equipment & Component Service Breakdown"}
                        </h2>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                            {isVN
                                ? "Chọn ngành hoặc gõ tên hãng/linh kiện (Kalmar, Bromma, PAT-Krüger, Gottwald, Krones, Hänel, PLC...) để xem chính xác những hạng mục Maintech trực tiếp thi công."
                                : "Select an industry or search by OEM brand/component (Kalmar, Bromma, PAT-Krüger, Gottwald, Krones, Hänel, PLC...) to inspect exact service scope."}
                        </p>
                    </div>

                    {/* Quick Search Input */}
                    <div className="relative w-full lg:w-80">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={
                                isVN
                                    ? "Tìm nhanh: Bromma, Krones, PLC, thủy lực..."
                                    : "Search: Bromma, Krones, PLC, hydraulic..."
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#C8102E] focus:ring-2 focus:ring-[#C8102E]/15"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery("")}
                                aria-label="Xóa tìm kiếm"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Industry Group Tabs */}
                {!trimmedQuery && (
                    <div className="mt-7 flex flex-wrap gap-2.5">
                        {technicalCatalog.map((group) => {
                            const Icon = groupIcons[group.id];
                            const isActive = group.id === activeGroupId;
                            return (
                                <button
                                    key={group.id}
                                    type="button"
                                    onClick={() => handleGroupChange(group.id)}
                                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all sm:text-[13px] ${
                                        isActive
                                            ? "bg-[#C8102E] text-white shadow-md shadow-[#C8102E]/25"
                                            : "border border-slate-200 bg-white text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                                    }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span>{isVN ? group.label_vi : group.label_en}</span>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                            isActive
                                                ? "bg-white/20 text-white"
                                                : "bg-slate-100 text-slate-600"
                                        }`}
                                    >
                                        {group.equipments.length}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* SEARCH RESULTS MODE */}
                {trimmedQuery && searchResults ? (
                    <div className="mt-7 space-y-5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                            <span>
                                {isVN
                                    ? `Tìm thấy ${searchResults.length} dòng thiết bị khớp với "${query.trim()}"`
                                    : `Found ${searchResults.length} equipment lines matching "${query.trim()}"`}
                            </span>
                            <button
                                type="button"
                                onClick={() => setQuery("")}
                                className="font-bold text-[#C8102E] hover:underline"
                            >
                                {isVN ? "Xem tất cả danh mục" : "Show full catalog"}
                            </button>
                        </div>

                        {searchResults.length === 0 ? (
                            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                                <p className="text-sm font-bold text-slate-800">
                                    {isVN
                                        ? "Chưa thấy từ khóa này trong danh mục tóm tắt."
                                        : "No direct match in the summary catalog."}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    {isVN
                                        ? "Gửi ảnh hoặc mã thiết bị qua Zalo/Hotline — kỹ sư trưởng Maintech sẽ phản hồi khả năng xử lý trong 15 phút."
                                        : "Send equipment photo or model via Zalo/Hotline — our Chief Engineer will confirm within 15 minutes."}
                                </p>
                                <div className="mt-4 flex flex-wrap justify-center gap-3">
                                    <a
                                        href="https://zalo.me/0918458399"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-lg bg-[#0068FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0055D4]"
                                    >
                                        {isVN ? "Nhắn Zalo kiểm tra ngay" : "Ask on Zalo"}
                                    </a>
                                    <a
                                        href="tel:+84918458399"
                                        className="rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#A00D25]"
                                    >
                                        Hotline: 0918 458 399
                                    </a>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-5">
                                {searchResults.map(({ groupLabel, equipment }) => (
                                    <EquipmentDetailCard
                                        key={equipment.id}
                                        equipment={equipment}
                                        groupBadge={groupLabel}
                                        isVN={isVN}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    /* INTERACTIVE TWO-COLUMN BREAKDOWN MODE */
                    <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[310px_minmax(0,1fr)]">
                        {/* Left Sidebar: Equipment Menu */}
                        <div className="flex flex-col gap-2.5">
                            <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                {isVN ? "Chọn dòng thiết bị cần xem" : "Select Equipment Line"}
                            </p>
                            {currentGroup.equipments.map((eq) => {
                                const selected = eq.id === activeEquipment.id;
                                return (
                                    <button
                                        key={eq.id}
                                        type="button"
                                        onClick={() => setSelectedEqId(eq.id)}
                                        className={`group flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all ${
                                            selected
                                                ? "border-[#C8102E] bg-white shadow-md ring-1 ring-[#C8102E]/20"
                                                : "border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white"
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p
                                                className={`text-sm font-extrabold leading-snug ${
                                                    selected
                                                        ? "text-[#C8102E]"
                                                        : "text-slate-900 group-hover:text-[#C8102E]"
                                                }`}
                                            >
                                                {isVN ? eq.name_vi : eq.name_en}
                                            </p>
                                            <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                                {isVN ? eq.shortDesc_vi : eq.shortDesc_en}
                                            </p>
                                            <div className="mt-2 flex flex-wrap gap-1">
                                                {eq.brands.slice(0, 3).map((b) => (
                                                    <span
                                                        key={b}
                                                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                                                    >
                                                        {b}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <ChevronRight
                                            className={`mt-0.5 h-4 w-4 shrink-0 transition-transform ${
                                                selected
                                                    ? "translate-x-0.5 text-[#C8102E]"
                                                    : "text-slate-400 group-hover:translate-x-0.5"
                                            }`}
                                        />
                                    </button>
                                );
                            })}
                        </div>

                        {/* Right Panel: Detailed Component Breakdown */}
                        <EquipmentDetailCard
                            equipment={activeEquipment}
                            groupBadge={isVN ? currentGroup.label_vi : currentGroup.label_en}
                            isVN={isVN}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}

function EquipmentDetailCard({
    equipment,
    groupBadge,
    isVN,
}: {
    equipment: EquipmentLine;
    groupBadge: string;
    isVN: boolean;
}) {
    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Equipment Header */}
            <div className="border-b border-slate-200 bg-slate-50/90 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#0B1221] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                        {groupBadge}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {equipment.brands.map((brand) => (
                            <span
                                key={brand}
                                className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700"
                            >
                                {brand}
                            </span>
                        ))}
                    </div>
                </div>
                <h3 className="mt-3 text-xl font-black text-slate-900 sm:text-2xl">
                    {isVN ? equipment.name_vi : equipment.name_en}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                    {isVN ? equipment.shortDesc_vi : equipment.shortDesc_en}
                </p>
            </div>

            {/* Subsystems Breakdown */}
            <div className="divide-y divide-slate-200 p-6">
                {equipment.subsystems.map((sub, idx) => (
                    <div key={sub.id} className={idx === 0 ? "pb-6" : "pt-6 pb-2"}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-base font-extrabold text-slate-900">
                                <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-xs font-black text-[#C8102E]">
                                    {idx + 1}
                                </span>
                                {isVN ? sub.name_vi : sub.name_en}
                            </h4>
                            <div className="flex flex-wrap gap-1.5">
                                {(isVN ? sub.serviceTypes_vi : sub.serviceTypes_en).map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <ul className="mt-4 grid grid-cols-1 gap-2.5">
                            {(isVN ? sub.items_vi : sub.items_en).map((item, i) => (
                                <li
                                    key={i}
                                    className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700"
                                >
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]" />
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>

            {/* Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                <p className="text-xs font-semibold text-slate-600">
                    {isVN
                        ? "Cần khảo sát hoặc kiểm tra linh kiện thay thế cho dòng máy này?"
                        : "Need an on-site inspection or OEM spare parts for this equipment?"}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                    <a
                        href="tel:+84918458399"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#A00D25]"
                    >
                        <Phone className="h-3.5 w-3.5" />
                        <span>0918 458 399</span>
                    </a>
                    <a
                        href="https://zalo.me/0918458399"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068FF] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#0055D4]"
                    >
                        <span>{isVN ? "Zalo báo giá nhanh" : "Zalo Quick Quote"}</span>
                    </a>
                    <Link
                        href="/profile"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-[#0B1221] hover:bg-[#0B1221] hover:text-white"
                    >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>{isVN ? "Hồ sơ PDF" : "Profile PDF"}</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
