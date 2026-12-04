// 📍 File: src/components/FloatingContactBar.tsx
"use client";

import { useEffect, useState } from "react";
import { Phone, ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";

export default function FloatingContactBar() {
    const pathname = usePathname();
    const { language } = useLanguage();
    const isVN = language === "VN";
    const [showTop, setShowTop] = useState(false);

    useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 360);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    if (
        pathname?.startsWith("/admin") ||
        pathname?.startsWith("/login") ||
        pathname?.startsWith("/profile")
    ) {
        return null;
    }

    return (
        <div className="fixed bottom-4 right-4 z-[9990] flex flex-col items-end gap-2 sm:bottom-5 sm:right-5 print:hidden">
            {/* Scroll to top (nhỏ gọn) */}
            <button
                type="button"
                aria-label={isVN ? "Về đầu trang" : "Back to top"}
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/90 text-slate-200 shadow-md backdrop-blur-md transition-all duration-300 hover:scale-110 hover:border-[#C8102E] hover:bg-[#C8102E] hover:text-white ${
                    showTop
                        ? "translate-y-0 opacity-85"
                        : "pointer-events-none translate-y-3 opacity-0"
                }`}
            >
                <ArrowUp className="h-4 w-4" strokeWidth={2.75} />
            </button>

            {/* 1-Touch Zalo: mặc định tròn gọn 44px, trỏ chuột vào sẽ bung mượt sang trái */}
            <a
                href="https://zalo.me/0918458399"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isVN ? "Chat Zalo kỹ thuật Maintech" : "Zalo Maintech Technical Support"}
                className="group flex h-11 flex-row-reverse items-center overflow-hidden rounded-full bg-[#0068FF] p-1 text-white shadow-[0_6px_18px_rgba(0,104,255,0.38)] transition-all duration-300 ease-out hover:scale-105 hover:bg-[#0055D4] hover:shadow-[0_10px_26px_rgba(0,104,255,0.52)]"
            >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-black tracking-tight text-[#0068FF] shadow-inner">
                    Zalo
                </span>
                <div className="flex max-w-0 flex-col overflow-hidden whitespace-nowrap leading-tight opacity-0 transition-all duration-300 ease-out group-hover:max-w-[175px] group-hover:pl-3 group-hover:pr-2 group-hover:opacity-100 group-focus-visible:max-w-[175px] group-focus-visible:pl-3 group-focus-visible:pr-2 group-focus-visible:opacity-100">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-sky-100">
                        {isVN ? "Chat Zalo 24/7" : "Zalo Support"}
                    </span>
                    <span className="text-[12px] font-bold text-white">
                        {isVN ? "Gửi ảnh sự cố ngay" : "Send fault photos"}
                    </span>
                </div>
            </a>

            {/* 1-Touch Hotline 24/7: mặc định tròn gọn 44px, trỏ chuột vào bung số 0918 458 399 */}
            <a
                href="tel:+84918458399"
                aria-label={isVN ? "Gọi Hotline khẩn cấp 0918 458 399" : "Call 24/7 Hotline 0918 458 399"}
                className="group flex h-11 flex-row-reverse items-center overflow-hidden rounded-full bg-[#C8102E] p-1 text-white shadow-[0_6px_20px_rgba(200,16,46,0.45)] transition-all duration-300 ease-out hover:scale-105 hover:bg-[#A00D25] hover:shadow-[0_10px_28px_rgba(200,16,46,0.6)]"
            >
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <span className="absolute inset-0 animate-ping rounded-full bg-white/35 opacity-60" />
                    <Phone className="relative h-4 w-4 text-white" strokeWidth={2.5} />
                </span>
                <div className="flex max-w-0 flex-col overflow-hidden whitespace-nowrap leading-tight opacity-0 transition-all duration-300 ease-out group-hover:max-w-[165px] group-hover:pl-3 group-hover:pr-2 group-hover:opacity-100 group-focus-visible:max-w-[165px] group-focus-visible:pl-3 group-focus-visible:pr-2 group-focus-visible:opacity-100">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-rose-100">
                        {isVN ? "Hotline khẩn 24/7" : "24/7 Emergency"}
                    </span>
                    <span className="text-[12px] font-extrabold tracking-wide text-white">
                        0918 458 399
                    </span>
                </div>
            </a>
        </div>
    );
}
