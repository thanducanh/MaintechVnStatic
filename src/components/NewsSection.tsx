// 📍 File: src/components/NewsSection.tsx
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Calendar, X, Clock, Phone, BookOpen, Anchor, Cpu, Layers, Factory } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import SectionHeading from "@/components/SectionHeading";

const CATEGORY_META: Record<
  string,
  { label_vi: string; label_en: string; badge: string; topBorder: string; icon: any }
> = {
  CANG_BIEN: {
    label_vi: "Cảng biển & RTG",
    label_en: "Seaports & RTG",
    badge: "bg-rose-50 text-[#C8102E] border-rose-200",
    topBorder: "border-t-[#C8102E]",
    icon: Anchor,
  },
  DIEN_DIEU_KHIEN: {
    label_vi: "Điện – PLC & Biến tần",
    label_en: "PLC & Drives",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    topBorder: "border-t-indigo-600",
    icon: Cpu,
  },
  NANG_HA: {
    label_vi: "Nâng hạ & An toàn",
    label_en: "Lifting & HSE",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    topBorder: "border-t-sky-600",
    icon: Layers,
  },
  NHA_MAY_FB: {
    label_vi: "Nhà máy F&B",
    label_en: "F&B Plants",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    topBorder: "border-t-emerald-600",
    icon: Factory,
  },
};

export default function NewsSection({ articles, config }: { articles: any[]; config?: any }) {
  const { language } = useLanguage();
  const isVN = language === "VN";
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);

  const formatDate = (date: string | Date) => {
    const value = new Date(date);
    if (Number.isNaN(value.getTime())) return "";
    const day = String(value.getUTCDate()).padStart(2, "0");
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const year = value.getUTCFullYear();
    return isVN ? `${day}/${month}/${year}` : `${month}/${day}/${year}`;
  };

  const displayArticles = (articles || []).slice(0, 4);

  return (
    <section className="relative overflow-hidden border-t border-slate-200 bg-white py-20 font-sans lg:py-24">
      <div className="mx-auto w-full max-w-7xl px-6 md:px-10">
        {/* HEADER */}
        <div className="mb-12 flex flex-col items-center justify-between gap-6 md:flex-row md:items-end">
          <div className="text-center md:text-left">
            <SectionHeading
              eyebrow={isVN ? "KIẾN THỨC CHUYÊN NGÀNH" : "ENGINEERING KNOWLEDGE"}
              title={isVN ? "CẨM NANG KỸ THUẬT" : "TECHNICAL INSIGHTS"}
              highlight="&"
              titleClassName="md:!text-4xl"
            />
          </div>
          <Link
            href="/news"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-[#C8102E] hover:text-[#C8102E]"
          >
            <BookOpen size={14} />
            {isVN ? "Xem tất cả bài viết" : "View All Guides"}
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* CLEAN IMAGE-FREE B2B EDITORIAL CARDS */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {displayArticles.map((item, idx) => {
            const title = isVN ? item.title : item.title_en || item.title;
            const summary = isVN
              ? item.summary || item.intro_lead
              : item.summary_en || item.intro_lead_en || item.summary || item.intro_lead;
            const meta = CATEGORY_META[item.category] || {
              label_vi: "Kỹ thuật công nghiệp",
              label_en: "Industrial Tech",
              badge: "bg-slate-100 text-slate-700 border-slate-200",
              topBorder: "border-t-slate-700",
              icon: BookOpen,
            };
            const IconComp = meta.icon;

            return (
              <motion.article
                key={item.id || item.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                onClick={() => setSelectedArticle(item)}
                className={`group flex cursor-pointer flex-col rounded-2xl border border-slate-200 border-t-4 ${meta.topBorder} bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl`}
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${meta.badge}`}
                  >
                    <IconComp size={12} />
                    {isVN ? meta.label_vi : meta.label_en}
                  </span>
                </div>

                <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} className="text-[#C8102E]" />
                    {formatDate(item.publishedAt || item.createdAt)}
                  </span>
                  {(item.readTime || item.readTime_en) && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} />
                      {isVN ? item.readTime : item.readTime_en || item.readTime}
                    </span>
                  )}
                </div>

                <h3 className="mb-3 text-base font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-[#C8102E]">
                  <Link
                    href={`/news/${item.slug || item.id}`}
                    onClick={(event) => event.stopPropagation()}
                    className="line-clamp-3"
                  >
                    {title}
                  </Link>
                </h3>

                <p className="mb-5 flex-1 line-clamp-4 text-xs leading-relaxed text-slate-600">
                  {summary}
                </p>

                {Array.isArray(item.tags) && item.tags.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 2).map((tag: string) => (
                      <span
                        key={tag}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <Link
                  href={`/news/${item.slug || item.id}`}
                  onClick={(event) => event.stopPropagation()}
                  className="mt-auto inline-flex items-center gap-1.5 border-t border-slate-100 pt-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0B1221] transition-colors group-hover:text-[#C8102E]"
                >
                  <span>{isVN ? "ĐỌC CHI TIẾT" : "READ GUIDE"}</span>
                  <ArrowRight
                    size={14}
                    className="text-[#C8102E] transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* CLEAN TECHNICAL READER MODAL */}
      <AnimatePresence>
        {selectedArticle && (
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm md:p-8"
            onClick={() => setSelectedArticle(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >
              <button
                onClick={() => setSelectedArticle(null)}
                aria-label="Đóng"
                className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-[#C8102E]"
              >
                <X size={18} />
              </button>

              <div className="bg-[#0B1221] px-6 py-6 pr-14 text-white sm:px-8">
                <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-300">
                  <span className="rounded bg-[#C8102E] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {isVN
                      ? CATEGORY_META[selectedArticle.category]?.label_vi || "Kỹ thuật"
                      : CATEGORY_META[selectedArticle.category]?.label_en || "Engineering"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} />
                    {formatDate(selectedArticle.createdAt)}
                  </span>
                  {selectedArticle.readTime && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} />
                      {isVN ? selectedArticle.readTime : selectedArticle.readTime_en || selectedArticle.readTime}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-extrabold leading-snug text-white sm:text-2xl">
                  {isVN ? selectedArticle.title : selectedArticle.title_en || selectedArticle.title}
                </h3>
              </div>

              <div className="overflow-y-auto p-6 sm:p-8">
                <div
                  className="prose prose-sm prose-slate max-w-none prose-headings:font-bold prose-headings:text-slate-900 prose-h3:mt-5 prose-h3:text-base prose-p:leading-relaxed prose-li:my-1"
                  dangerouslySetInnerHTML={{
                    __html:
                      (isVN
                        ? selectedArticle.content
                        : selectedArticle.content_en || selectedArticle.content) || "",
                  }}
                />

                <div className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row">
                  <a
                    href="tel:+84918458399"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-slate-900"
                  >
                    <Phone size={15} /> {isVN ? "Tư vấn kỹ sư: 0918 458 399" : "Call Engineer: 0918 458 399"}
                  </a>
                  <Link
                    href={`/news/${selectedArticle.slug}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-[#C8102E] hover:text-[#C8102E]"
                  >
                    {isVN ? "Mở trang bài viết đầy đủ" : "Open Full Article"}
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
