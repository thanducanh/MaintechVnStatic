// 📍 File: src/components/CompanyIntroVideo.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize2,
  RotateCcw,
  Film,
  FileDown,
  Phone,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface ShowreelScene {
  id: string;
  image: string;
  badge_vi: string;
  badge_en: string;
  title_vi: string;
  title_en: string;
  subtitle_vi: string;
  subtitle_en: string;
  tags: string[];
  kenBurns: string;
}

const SCENE_DURATION_MS = 8000; // 8s per scene -> 48s total corporate showreel

const SCENES: ShowreelScene[] = [
  {
    id: "intro",
    image: "/images/maintech-page-banner.png",
    badge_vi: "MAINTECH VIETNAM • MST 3702888448",
    badge_en: "MAINTECH VIETNAM • TAX ID 3702888448",
    title_vi: "ĐỐI TÁC KỸ THUẬT TIN CẬY CHO CẢNG BIỂN & NHÀ MÁY",
    title_en: "TRUSTED ENGINEERING PARTNER FOR PORTS & FACTORIES",
    subtitle_vi:
      "Cung cấp giải pháp lắp đặt, bảo trì định kỳ (AMC), đại tu và ứng cứu sự cố 24/7 tại Việt Nam & Đông Nam Á.",
    subtitle_en:
      "Delivering turnkey installation, preventive maintenance (AMC), overhaul & 24/7 breakdown response across Vietnam & SEA.",
    tags: ["20+ Năm Kinh Nghiệm", "Ứng Cứu 24/7", "Chuẩn OEM"],
    kenBurns: "scale-110 translate-x-2",
  },
  {
    id: "port",
    image: "/uploads/services/1778675193146_ThietKeLapDatThietBiCang.png",
    badge_vi: "01 • THIẾT BỊ CẢNG BIỂN & CONTAINER",
    badge_en: "01 • PORT & CONTAINER EQUIPMENT",
    title_vi: "BẢO TRÌ & ĐẠI TU CẨU RTG, MHC, REACH STACKER",
    title_en: "RTG, MHC & REACH STACKER OVERHAUL & AMC",
    subtitle_vi:
      "Chuyên sâu khung chụp Spreader Bromma, cảm biến quá tải PAT-Krüger, điện – PLC Siemens/ABB và thủy lực Kalmar.",
    subtitle_en:
      "Specialists in Bromma spreaders, PAT-Krüger overload systems, Siemens/ABB PLC drives, and Kalmar hydraulics.",
    tags: ["Kalmar", "Gottwald", "Bromma", "PAT-Krüger"],
    kenBurns: "scale-110 -translate-x-2",
  },
  {
    id: "fb",
    image: "/uploads/services/1778675445942_BaoTriThietBiNganhFB.png",
    badge_vi: "02 • NHÀ MÁY F&B & TỰ ĐỘNG HÓA",
    badge_en: "02 • F&B PLANTS & AUTOMATION",
    title_vi: "DÂY CHUYỀN CHIẾT RÓT KRONES & KHO ĐỨNG HÄNEL",
    title_en: "KRONES FILLING LINES & HÄNEL VERTICAL STORAGE",
    subtitle_vi:
      "Bảo trì tổng thể Shutdown chuẩn vệ sinh ISO/HACCP, hiệu chuẩn cảm biến quang, biến tần, Servo và bơm thực phẩm CIP.",
    subtitle_en:
      "ISO/HACCP shutdown overhauls, optical sensor & servo/VFD calibration, sanitary CIP pumps & Hänel storage systems.",
    tags: ["Krones", "Hänel", "Rieckermann", "ISO / HACCP"],
    kenBurns: "scale-110 translate-y-1",
  },
  {
    id: "lifting",
    image: "/uploads/services/1778675397430_ThietKeLapDatThietBiNangHa.png",
    badge_vi: "03 • CẦU TRỤC & NÂNG HẠ KHO XƯỞNG",
    badge_en: "03 • OVERHEAD CRANES & WAREHOUSE LIFTING",
    title_vi: "LẮP ĐẶT & CẢI TẠO BIẾN TẦN CHỐNG LẮC TẢI",
    title_en: "VFD ANTI-SWAY MODERNIZATION & INSTALLATION",
    subtitle_vi:
      "Cầu trục dầm đơn/đôi 1–50 tấn, nâng cấp biến tần khởi động mềm tiết kiệm ~18% điện năng, kiểm định an toàn 100%.",
    subtitle_en:
      "1–50t overhead cranes, soft-start VFD retrofits saving ~18% energy, industrial remotes & 100% load certification.",
    tags: ["Cầu trục 1–50 Tấn", "Biến tần VFD", "Tiết kiệm ~18% điện"],
    kenBurns: "scale-110 -translate-y-1",
  },
  {
    id: "team",
    image: "/uploads/services/ceo-maintech.png",
    badge_vi: "04 • ĐỘI NGŨ CHUYÊN GIA & CHỨNG CHỈ OEM",
    badge_en: "04 • LEADERSHIP & OEM CERTIFICATIONS",
    title_vi: "KỸ SƯ TRƯỞNG ĐÀO TẠO TRỰC TIẾP TỪ HÃNG QUỐC TẾ",
    title_en: "CHIEF ENGINEERS CERTIFIED BY GLOBAL OEMS",
    subtitle_vi:
      "Dẫn dắt bởi CEO Nguyễn Đình Thanh & đội ngũ kỹ sư đạt bằng cấp chính hãng Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, Krones.",
    subtitle_en:
      "Led by CEO Nguyen Dinh Thanh and OEM-trained engineers certified by Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel & Krones.",
    tags: ["Kalmar Certified", "Gottwald MHC", "Bromma PLC"],
    kenBurns: "scale-105",
  },
  {
    id: "cta",
    image: "/uploads/services/1778675523223_BaoTriThietBiCang.png",
    badge_vi: "LIÊN HỆ KHẢO SÁT & ỨNG CỨU 24/7",
    badge_en: "24/7 TECHNICAL SURVEY & EMERGENCY RESPONSE",
    title_vi: "MAINTECH VIETNAM — PHẢN HỒI KHẨN < 2 GIỜ",
    title_en: "MAINTECH VIETNAM — < 2-HOUR RESPONSE SLA",
    subtitle_vi:
      "Hotline / Zalo 24/7: +84 918 458 399 • Email: maintechvietnam@gmail.com • TP. Thuận An, Bình Dương.",
    subtitle_en:
      "24/7 Hotline / Zalo: +84 918 458 399 • Email: maintechvietnam@gmail.com • Thuan An, Binh Duong, Vietnam.",
    tags: ["Hotline 0918 458 399", "Zalo 24/7", "maintechvn.com.vn"],
    kenBurns: "scale-110",
  },
];

function formatTime(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function CompanyIntroVideo() {
  const { language } = useLanguage();
  const isVN = language === "VN";

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const totalDurationMs = SCENES.length * SCENE_DURATION_MS;
  const currentIndex = Math.min(
    SCENES.length - 1,
    Math.floor(elapsedMs / SCENE_DURATION_MS)
  );
  const currentScene = SCENES[currentIndex];
  const progressPct = Math.min(100, (elapsedMs / totalDurationMs) * 100);
  const isFinished = elapsedMs >= totalDurationMs;

  useEffect(() => {
    if (!isPlaying) return;
    const tick = 100;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        if (prev + tick >= totalDurationMs) {
          setIsPlaying(false);
          return totalDurationMs;
        }
        return prev + tick;
      });
    }, tick);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalDurationMs]);

  const handlePlayToggle = () => {
    if (isFinished) {
      setElapsedMs(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const goToScene = (idx: number) => {
    const safe = Math.max(0, Math.min(SCENES.length - 1, idx));
    setElapsedMs(safe * SCENE_DURATION_MS);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setElapsedMs(Math.floor(ratio * totalDurationMs));
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <section
      id="company-video"
      className="relative overflow-hidden border-t border-slate-200 bg-white py-16 text-slate-900 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-6 md:px-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C8102E]/25 bg-rose-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C8102E]">
              <Film className="h-3.5 w-3.5" />
              {isVN ? "VIDEO GIỚI THIỆU DOANH NGHIỆP (48 GIÂY)" : "CORPORATE SHOWREEL (48 SEC)"}
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
              {isVN
                ? "Tổng quan Năng lực Maintech Vietnam"
                : "Maintech Vietnam Capabilities in 48 Seconds"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {isVN
                ? "Bấm phát để xem nhanh toàn bộ năng lực thiết bị cảng biển, dây chuyền F&B, cầu trục kho xưởng và đội ngũ kỹ sư OEM."
                : "Press play for a rapid overview of our port cranes, F&B production lines, overhead lifting & OEM-certified engineering team."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B1221] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#C8102E]"
            >
              <FileDown className="h-4 w-4" />
              <span>{isVN ? "Hồ sơ Năng lực (PDF)" : "Company Profile (PDF)"}</span>
            </Link>
            <a
              href="tel:+84918458399"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-[#C8102E] hover:text-[#C8102E]"
            >
              <Phone className="h-4 w-4 text-[#C8102E]" />
              <span>0918 458 399</span>
            </a>
          </div>
        </div>

        {/* 16:9 Cinema Showreel Player */}
        <div
          ref={containerRef}
          className="group relative mt-8 overflow-hidden rounded-2xl border border-slate-300 bg-[#0B1221] shadow-2xl"
        >
          <div className="relative aspect-video w-full overflow-hidden select-none">
            {/* Animated Scene Backdrop */}
            {SCENES.map((scene, idx) => {
              const active = idx === currentIndex;
              return (
                <div
                  key={scene.id}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                  }`}
                >
                  <Image
                    src={scene.image}
                    alt={isVN ? scene.title_vi : scene.title_en}
                    fill
                    sizes="(max-width: 1200px) 100vw, 1100px"
                    className={`object-cover transition-transform duration-[7500ms] ease-out ${
                      scene.id === "team" ? "object-top" : "object-center"
                    } ${active && isPlaying ? scene.kenBurns : "scale-100"}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/92 via-[#070B14]/40 to-[#070B14]/35" />
                </div>
              );
            })}

            {/* Top Brand Watermark */}
            <div className="absolute left-4 top-4 z-20 flex items-center gap-2.5 rounded-lg bg-[#0B1221]/75 px-3 py-1.5 backdrop-blur-md border border-white/10 sm:left-6 sm:top-5">
              <div className="relative h-5 w-5 shrink-0">
                <Image
                  src="/images/site-logo-maintech.png"
                  alt="Maintech"
                  fill
                  className="object-contain"
                />
              </div>
              <span className="text-xs font-black tracking-tight text-white">
                <span className="text-[#ff2a4b]">MAIN</span>
                <span className="text-[#38bdf8]">TECH</span> VIETNAM
              </span>
              <span className="hidden text-[10px] font-semibold text-slate-300 sm:inline">
                • CORPORATE SHOWREEL
              </span>
            </div>

            {/* Scene Counter Pill */}
            <div className="absolute right-4 top-4 z-20 rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md sm:right-6 sm:top-5">
              {currentIndex + 1} / {SCENES.length}
            </div>

            {/* Center Big Play Button Overlay (when paused) */}
            {!isPlaying && (
              <button
                type="button"
                onClick={handlePlayToggle}
                aria-label={isFinished ? "Phát lại video" : "Phát video giới thiệu"}
                className="absolute left-1/2 top-1/2 z-30 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 bg-[#C8102E]/95 text-white shadow-[0_0_40px_rgba(200,16,46,0.65)] transition-transform duration-200 hover:scale-110 sm:h-20 sm:w-20"
              >
                {isFinished ? (
                  <RotateCcw className="h-8 w-8" />
                ) : (
                  <Play className="ml-1 h-8 w-8 fill-current sm:h-9 sm:w-9" />
                )}
              </button>
            )}

            {/* Animated Subtitle / Lower-Third Area */}
            <div className="absolute bottom-14 left-4 right-4 z-20 sm:bottom-16 sm:left-8 sm:right-8">
              <span className="inline-block rounded bg-[#C8102E] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-white shadow sm:text-[11px]">
                {isVN ? currentScene.badge_vi : currentScene.badge_en}
              </span>
              <h3 className="mt-2 max-w-3xl text-lg font-black leading-tight text-white drop-shadow-md sm:text-2xl md:text-3xl">
                {isVN ? currentScene.title_vi : currentScene.title_en}
              </h3>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-200 drop-shadow sm:text-sm">
                {isVN ? currentScene.subtitle_vi : currentScene.subtitle_en}
              </p>
              <div className="mt-2.5 hidden flex-wrap gap-1.5 sm:flex">
                {currentScene.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Player Control Bar */}
            <div className="absolute bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-4 pb-3 pt-4 sm:px-6">
              {/* Scrubbable Progress Bar */}
              <div
                onClick={handleScrub}
                className="mb-2.5 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/25"
              >
                <div
                  className="h-full rounded-full bg-[#C8102E] transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-3 text-white">
                <div className="flex items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={handlePlayToggle}
                    aria-label={isPlaying ? "Tạm dừng" : "Phát"}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-[#C8102E] transition"
                  >
                    {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => goToScene(currentIndex - 1)}
                    aria-label="Cảnh trước"
                    className="rounded p-1 text-white/80 hover:bg-white/15 hover:text-white"
                  >
                    <SkipBack size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToScene(currentIndex + 1)}
                    aria-label="Cảnh tiếp"
                    className="rounded p-1 text-white/80 hover:bg-white/15 hover:text-white"
                  >
                    <SkipForward size={15} />
                  </button>
                  <span className="font-mono text-xs font-semibold text-slate-200">
                    {formatTime(elapsedMs)} / {formatTime(totalDurationMs)}
                  </span>
                </div>

                {/* Chapter dots + Fullscreen */}
                <div className="flex items-center gap-2">
                  <div className="hidden items-center gap-1.5 sm:flex">
                    {SCENES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goToScene(idx)}
                        title={isVN ? s.badge_vi : s.badge_en}
                        className={`h-2 rounded-full transition-all ${
                          idx === currentIndex
                            ? "w-6 bg-[#C8102E]"
                            : "w-2 bg-white/40 hover:bg-white/80"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    aria-label="Toàn màn hình"
                    className="rounded p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
                  >
                    <Maximize2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
