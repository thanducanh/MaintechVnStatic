// 📍 File: src/components/CaseStudiesSection.tsx
"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
    MapPin,
    Calendar,
    ArrowUpRight,
    CheckCircle2,
    X,
    Phone,
    FileDown,
    Wrench,
    Anchor,
    Factory,
    Layers,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { caseStudies, type CaseStudyItem } from "@/data/case-studies";

type FilterKey = "ALL" | "PORT" | "FB" | "LIFTING";

export default function CaseStudiesSection() {
    const { language } = useLanguage();
    const isVN = language === "VN";
    const [activeFilter, setActiveFilter] = useState<FilterKey>("ALL");
    const [selectedProject, setSelectedProject] = useState<CaseStudyItem | null>(null);

    useEffect(() => {
        if (!selectedProject) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelectedProject(null);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [selectedProject]);

    const filters: { key: FilterKey; label_vi: string; label_en: string }[] = [
        { key: "ALL", label_vi: "Tất cả dự án", label_en: "All Projects" },
        { key: "PORT", label_vi: "Cảng biển & Container", label_en: "Seaports & Cranes" },
        { key: "FB", label_vi: "Nhà máy F&B", label_en: "F&B Plants" },
        { key: "LIFTING", label_vi: "Nâng hạ & Kho bãi", label_en: "Lifting & Warehousing" },
    ];

    const filtered =
        activeFilter === "ALL"
            ? caseStudies
            : caseStudies.filter((item) => item.category === activeFilter);

    return (
        <section
            id="case-studies"
            className="relative overflow-hidden border-t border-slate-200 bg-[#F8FAFC] py-20 text-slate-900 md:py-24"
        >
            <div className="container mx-auto max-w-7xl px-6 md:px-10">
                {/* Header */}
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#C8102E]/25 bg-rose-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C8102E]">
                            <Wrench className="h-3.5 w-3.5" />
                            {isVN ? "DỰ ÁN THỰC TẾ TIÊU BIỂU" : "FEATURED CASE STUDIES"}
                        </span>
                        <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
                            {isVN
                                ? "Năng lực triển khai tại Cảng biển & Nhà máy"
                                : "Proven Execution Across Ports & Industrial Plants"}
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-slate-600 md:text-base">
                            {isVN
                                ? "Các hạng mục bảo trì định kỳ (AMC), đại tu cẩu RTG/MHC/Reach Stacker và dây chuyền F&B được đội ngũ kỹ sư Maintech thực hiện trực tiếp tại hiện trường."
                                : "Real-world AMC maintenance, RTG/MHC/Reach Stacker overhauls, and F&B production line engineering delivered on-site by Maintech specialists."}
                        </p>
                    </div>

                    <Link
                        href="/profile"
                        className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-[#0B1221] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#C8102E] md:self-auto"
                    >
                        <FileDown className="h-4 w-4" />
                        <span>{isVN ? "Tải Hồ sơ Năng lực (PDF)" : "Download Profile (PDF)"}</span>
                    </Link>
                </div>

                {/* Filter Tabs */}
                <div className="mt-8 flex flex-wrap gap-2.5">
                    {filters.map((f) => {
                        const active = activeFilter === f.key;
                        return (
                            <button
                                key={f.key}
                                type="button"
                                onClick={() => setActiveFilter(f.key)}
                                className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all ${
                                    active
                                        ? "bg-[#C8102E] text-white shadow-md shadow-[#C8102E]/25"
                                        : "border border-slate-200 bg-white text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                                }`}
                            >
                                {isVN ? f.label_vi : f.label_en}
                            </button>
                        );
                    })}
                </div>

                {/* Project Cards Grid — Clean B2B Technical Dossier Cards (Zero repeated AI photos) */}
                <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
                    {filtered.map((project, idx) => {
                        const isPort = project.category === "PORT";
                        const isFb = project.category === "FB";
                        const accentTop = isPort
                            ? "border-t-[#C8102E]"
                            : isFb
                            ? "border-t-emerald-600"
                            : "border-t-sky-600";
                        const badgeStyle = isPort
                            ? "bg-rose-50 text-[#C8102E] border-rose-200"
                            : isFb
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-sky-50 text-sky-700 border-sky-200";
                        const IconComp = isPort ? Anchor : isFb ? Factory : Layers;

                        return (
                            <article
                                key={project.id}
                                onClick={() => setSelectedProject(project)}
                                className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 border-t-4 ${accentTop} bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl`}
                            >
                                {/* Top Dossier Header */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span
                                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${badgeStyle}`}
                                    >
                                        <IconComp className="h-3.5 w-3.5" />
                                        {isVN ? project.categoryLabel_vi : project.categoryLabel_en}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-500">
                                            PRJ-0{idx + 1}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                                            <Calendar className="h-3 w-3 text-[#C8102E]" />
                                            {project.year}
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C8102E]" />
                                    <span className="truncate">
                                        {isVN ? project.location_vi : project.location_en}
                                    </span>
                                </div>

                                {/* Title & Summary */}
                                <h3 className="mt-3 text-lg font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-[#C8102E]">
                                    {isVN ? project.title_vi : project.title_en}
                                </h3>
                                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                                    {isVN ? project.summary_vi : project.summary_en}
                                </p>

                                {/* Key Metrics */}
                                <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
                                    {project.metrics.map((m, i) => (
                                        <div key={i} className="text-center">
                                            <p className="text-sm font-black text-slate-900 sm:text-base">
                                                {m.value}
                                            </p>
                                            <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                                                {isVN ? m.label_vi : m.label_en}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* Brands + CTA */}
                                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                    <div className="flex flex-wrap gap-1.5">
                                        {project.equipmentBrands.map((brand) => (
                                            <span
                                                key={brand}
                                                className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                                            >
                                                {brand}
                                            </span>
                                        ))}
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#C8102E] transition group-hover:translate-x-0.5">
                                        {isVN ? "Chi tiết" : "Details"}
                                        <ArrowUpRight className="h-4 w-4" />
                                    </span>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </div>

            {/* Project Detail Modal (Light Executive Theme) */}
            {selectedProject && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
                    onClick={() => setSelectedProject(null)}
                >
                    <div
                        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setSelectedProject(null)}
                            aria-label="Đóng"
                            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow transition hover:bg-[#C8102E] hover:text-white"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <div className="bg-[#0B1221] px-6 py-6 pr-14 text-white sm:px-8 sm:py-7">
                            <span className="inline-block rounded bg-[#C8102E] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                                {isVN
                                    ? selectedProject.categoryLabel_vi
                                    : selectedProject.categoryLabel_en}
                            </span>
                            <h3 className="mt-3 text-xl font-black leading-snug text-white sm:text-2xl">
                                {isVN ? selectedProject.title_vi : selectedProject.title_en}
                            </h3>
                        </div>

                        <div className="p-6 sm:p-8">
                            <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5 text-[#C8102E]" />
                                    {selectedProject.year}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-[#C8102E]" />
                                    {isVN ? selectedProject.location_vi : selectedProject.location_en}
                                </span>
                            </div>

                            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                                {selectedProject.metrics.map((m, i) => (
                                    <div key={i} className="text-center">
                                        <p className="text-base font-black text-slate-900 sm:text-lg">
                                            {m.value}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                            {isVN ? m.label_vi : m.label_en}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                                    {isVN ? "Phạm vi công việc thực hiện" : "Scope of Work Delivered"}
                                </h4>
                                <ul className="mt-3 space-y-2.5">
                                    {(isVN ? selectedProject.scope_vi : selectedProject.scope_en).map(
                                        (step, idx) => (
                                            <li
                                                key={idx}
                                                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                                            >
                                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                                <span>{step}</span>
                                            </li>
                                        )
                                    )}
                                </ul>
                            </div>

                            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                                    {isVN ? "Hiệu quả bàn giao" : "Verified Outcome"}
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-slate-800">
                                    {isVN ? selectedProject.result_vi : selectedProject.result_en}
                                </p>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
                                <a
                                    href="tel:+84918458399"
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#A00D25]"
                                >
                                    <Phone className="h-4 w-4" />
                                    {isVN ? "Gọi khảo sát: 0918 458 399" : "Call 24/7: 0918 458 399"}
                                </a>
                                <a
                                    href="https://zalo.me/0918458399"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#0068FF] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#0055D4]"
                                >
                                    {isVN ? "Chat Zalo báo giá" : "Zalo Quotation"}
                                </a>
                                <Link
                                    href="/profile"
                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-100 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-[#0B1221] hover:bg-[#0B1221] hover:text-white"
                                >
                                    <FileDown className="h-4 w-4" />
                                    {isVN ? "Hồ sơ Năng lực (PDF)" : "Company Profile (PDF)"}
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
