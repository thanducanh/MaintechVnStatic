// 📍 File: src/components/NewsPageClient.tsx
"use client";

import { motion } from "framer-motion";
import { Calendar, ArrowRight, Search, Clock, Anchor, Cpu, Layers, Factory, BookOpen } from "lucide-react";
import { useState, useMemo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import Link from "next/link";

interface Article {
  id: number;
  title: string;
  summary: string | null;
  content: string;
  category: string;
  imageUrl?: string | null;
  slug: string;
  createdAt: string | Date;
  title_en?: string | null;
  summary_en?: string | null;
  content_en?: string | null;
  readTime?: string;
  readTime_en?: string;
  tags?: string[];
}

const CAT_INFO: Record<string, { vi: string; en: string; badge: string; border: string; icon: any }> = {
  CANG_BIEN: {
    vi: "Cảng biển & RTG",
    en: "Seaports & RTG",
    badge: "bg-rose-50 text-[#C8102E] border-rose-200",
    border: "border-t-[#C8102E]",
    icon: Anchor,
  },
  DIEN_DIEU_KHIEN: {
    vi: "Điện – PLC & Biến tần",
    en: "PLC & Drives",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    border: "border-t-indigo-600",
    icon: Cpu,
  },
  NANG_HA: {
    vi: "Nâng hạ & An toàn",
    en: "Lifting & HSE",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    border: "border-t-sky-600",
    icon: Layers,
  },
  NHA_MAY_FB: {
    vi: "Nhà máy F&B",
    en: "F&B Plants",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    border: "border-t-emerald-600",
    icon: Factory,
  },
};

export default function NewsPageClient({ articles }: { articles: Article[] }) {
  const { language } = useLanguage();
  const isVN = language === "VN";
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL");

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(articles.map((a) => a.category).filter(Boolean)))],
    [articles]
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return articles.filter((a) => {
      if (activeCategory !== "ALL" && a.category !== activeCategory) return false;
      if (q) {
        const hay = [a.title, a.title_en, a.summary, a.summary_en, ...(a.tags || [])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, activeCategory, searchTerm]);

  const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString(isVN ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  return (
    <div className="bg-[#F8FAFC] py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        {/* Filter + Search Bar */}
        <div className="mb-10 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              const label =
                cat === "ALL"
                  ? isVN
                    ? "Tất cả"
                    : "All"
                  : isVN
                  ? CAT_INFO[cat]?.vi || cat
                  : CAT_INFO[cat]?.en || cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    active
                      ? "bg-[#C8102E] text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-[#C8102E] hover:text-[#C8102E]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isVN ? "Tìm theo thiết bị, PLC, F&B..." : "Search guides..."}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-[#C8102E] focus:bg-white"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {filtered.map((item) => {
              const title = !isVN && item.title_en ? item.title_en : item.title;
              const summary = !isVN && item.summary_en ? item.summary_en : item.summary;
              const info = CAT_INFO[item.category] || {
                vi: "Kỹ thuật",
                en: "Engineering",
                badge: "bg-slate-100 text-slate-700 border-slate-200",
                border: "border-t-slate-700",
                icon: BookOpen,
              };
              const IconComp = info.icon;

              return (
                <Link key={item.id ?? item.slug} href={`/news/${item.slug}`}>
                  <motion.article
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className={`group flex h-full flex-col rounded-2xl border border-slate-200 border-t-4 ${info.border} bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl`}
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${info.badge}`}
                      >
                        <IconComp size={13} />
                        {isVN ? info.vi : info.en}
                      </span>
                      <div className="flex items-center gap-3 text-[11px] font-medium text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-[#C8102E]" />
                          {formatDate(item.createdAt)}
                        </span>
                        {item.readTime && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} />
                            {isVN ? item.readTime : item.readTime_en || item.readTime}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mb-3 text-lg font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-[#C8102E]">
                      {title}
                    </h3>
                    <p className="mb-5 flex-1 text-sm leading-relaxed text-slate-600">{summary}</p>

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(item.tags || []).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                        {isVN ? "Đọc bài" : "Read"} <ArrowRight size={14} />
                      </span>
                    </div>
                  </motion.article>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm font-medium text-slate-500">
            {isVN ? "Không tìm thấy bài viết kỹ thuật phù hợp." : "No matching technical articles found."}
          </div>
        )}
      </div>
    </div>
  );
}
