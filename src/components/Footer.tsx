"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Phone, Twitter, Loader2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import toast from "react-hot-toast";

function ZaloFooterIcon() {
    return (
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
            <rect x="0" y="0" width="48" height="48" rx="10" fill="#0068FF" />
            <path d="M24 7.5c-9.9 0-17.5 6.4-17.5 14.3 0 4.2 2.15 7.95 5.6 10.55-.28 2.5-1.5 4.75-2.7 6.2-.3.36.03.92.5.8 3.2-.74 6.5-2.28 8.6-3.6 1.68.42 3.48.65 5.5.65 9.9 0 17.5-6.4 17.5-14.6S33.9 7.5 24 7.5z" fill="#FFFFFF" />
            <text x="24" y="26.5" textAnchor="middle" fill="#0068FF" fontFamily="Arial, Helvetica, sans-serif" fontWeight="900" fontSize="13.5" letterSpacing="-0.5">Zalo</text>
        </svg>
    );
}

function WhatsAppFooterIcon() {
    return (
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
            <rect x="0" y="0" width="48" height="48" rx="10" fill="#25D366" />
            <path fill="#FFFFFF" d="M24.08 8.2c-8.72 0-15.8 7.08-15.8 15.8 0 2.79.73 5.51 2.12 7.9l-2.26 8.24 8.43-2.21a15.74 15.74 0 0 0 7.5 1.91h.01c8.71 0 15.8-7.08 15.8-15.8 0-4.22-1.65-8.19-4.63-11.18a15.7 15.7 0 0 0-11.17-4.66zm0 28.97h-.01a13.1 13.1 0 0 1-6.67-1.82l-.48-.28-5 1.31 1.34-4.88-.31-.5a13.08 13.08 0 0 1-2.01-7.01c0-7.24 5.9-13.15 13.16-13.15 3.51 0 6.81 1.37 9.29 3.86a13.05 13.05 0 0 1 3.85 9.3c0 7.25-5.91 13.17-13.16 13.17zm7.22-9.85c-.4-.2-2.34-1.16-2.7-1.29-.36-.13-.63-.2-.9.2-.26.4-1.02 1.29-1.25 1.55-.23.26-.46.3-.86.1-.4-.2-1.67-.62-3.19-1.96-1.18-1.05-1.97-2.34-2.21-2.74-.23-.4-.02-.61.18-.81.18-.18.4-.46.6-.69.2-.23.26-.4.4-.66.13-.26.07-.5-.03-.7-.1-.2-.9-2.15-1.22-2.94-.32-.77-.65-.67-.9-.68h-.76c-.26 0-.7.1-1.06.5-.36.4-1.39 1.35-1.39 3.3s1.43 3.83 1.62 4.1c.2.26 2.8 4.28 6.78 6 .94.41 1.69.66 2.26.84.95.3 1.81.26 2.5.16.77-.11 2.34-.96 2.67-1.89.33-.93.33-1.72.23-1.89-.1-.16-.36-.26-.76-.46z" />
        </svg>
    );
}

function TelegramFooterIcon() {
    return (
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
            <rect x="0" y="0" width="48" height="48" rx="10" fill="#229ED9" />
            <path fill="#FFFFFF" d="M36.8 12.1 9.1 22.8c-1.88.75-1.87 1.81-.34 2.28l7.1 2.22 16.46-10.38c.78-.48 1.49-.22.91.31L19.9 29.26l-.52 7.32c.74 0 1.07-.34 1.49-.74l3.58-3.49 7.45 5.51c1.37.75 2.36.37 2.7-1.27l4.88-23.03c.5-2-.76-2.91-2.68-1.46z" />
        </svg>
    );
}

export default function Footer({ config, contactData }: { config?: any; contactData?: any }) {
    const { language } = useLanguage();
    const isVN = language === "VN";
    const [newsletterEmail, setNewsletterEmail] = useState("");
    const [subscribing, setSubscribing] = useState(false);

    const handleSubscribe = async (e: React.FormEvent) => {
        e.preventDefault();
        const email = newsletterEmail.trim();
        if (!email) return;
        setSubscribing(true);
        try {
            const res = await fetch("/api/newsletter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                toast.error(data.error || (isVN ? "Đăng ký thất bại!" : "Subscription failed!"));
                return;
            }
            toast.success(isVN ? "Đăng ký nhận tin thành công!" : "Subscribed successfully!");
            setNewsletterEmail("");
        } catch {
            toast.error(isVN ? "Lỗi kết nối, vui lòng thử lại!" : "Connection error, please try again!");
        } finally {
            setSubscribing(false);
        }
    };

    const footer = config?.footer || {};
    const phone = footer.phone || contactData?.contact?.hotline || contactData?.phone || "+84 918 458 399";
    const email = footer.email || contactData?.contact?.email || contactData?.email || "mtv@maintechvn.com.vn";

    const zaloValue = typeof footer.zalo === "string" ? footer.zalo.trim() : "";
    const zaloNumber = footer.zalo || "84918458399";
    const zaloHref = /^https?:\/\//i.test(zaloValue)
        ? zaloValue
        : `https://zalo.me/${String(zaloNumber).replace(/[^\d]/g, "")}`;

    const waValue = typeof footer.whatsapp === "string" ? footer.whatsapp.trim() : "";
    const waNumber = waValue || footer.hotline || phone || "84918458399";
    const cleanWaNumber = String(waNumber).replace(/[^\d+]/g, "");
    const whatsappHref = /^https?:\/\//i.test(waValue)
        ? waValue
        : cleanWaNumber.length > 10
            ? `https://wa.me/${cleanWaNumber.replace(/^\+/, "")}`
            : `tel:${cleanWaNumber}`;

    const twitterValue = typeof footer.twitter === "string" ? footer.twitter.trim() : "";
    const twitterHref = twitterValue
        ? (/^https?:\/\//i.test(twitterValue) ? twitterValue : `https://x.com/${twitterValue}`)
        : "";

    const services = isVN ? ["Bảo trì cẩu trục", "Lắp đặt máy móc F&B", "Hệ thống điện điều khiển", "Cung cấp phụ tùng"] : ["Crane maintenance", "F&B machinery installation", "Electrical control systems", "Spare parts supply"];
    const navigation = [
        { label: isVN ? "Về chúng tôi" : "About us", href: "/about" },
        { label: isVN ? "Dịch vụ" : "Services", href: "/services" },
        { label: isVN ? "Hồ sơ năng lực (PDF)" : "Company Profile (PDF)", href: "/profile" },
        { label: isVN ? "Liên hệ" : "Contact", href: "/contact" },
    ];
    const telegramValue = typeof footer.telegram === "string" ? footer.telegram.trim() : "";
    const telegramHref = telegramValue
        ? (/^https?:\/\//i.test(telegramValue) ? telegramValue : `https://t.me/${telegramValue}`)
        : "https://t.me/maintechvn";

    const socials = [
        { label: "Zalo", href: zaloHref, external: true, content: <ZaloFooterIcon /> },
        { label: "WhatsApp", href: whatsappHref, external: !whatsappHref.startsWith("tel:"), content: <WhatsAppFooterIcon /> },
        { label: "Telegram", href: telegramHref, external: true, content: <TelegramFooterIcon /> },
        ...(twitterHref ? [{ label: "X", href: twitterHref, external: true, content: <Twitter size={20} /> }] : []),
    ];

    return (
        <footer id="footer-contact" className="w-full overflow-hidden border-t border-[#C8102E]/40 bg-[#070910] py-16 font-sans text-white lg:py-20">
            <div className="mx-auto w-full max-w-screen-2xl px-6 md:px-12 lg:px-16">
                <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4 lg:gap-10">
                    <div>
                        <Link href="/" className="mb-6 inline-flex items-baseline"><span className="text-3xl font-bold text-[#C8102E]">MAIN</span><span className="text-3xl font-bold text-[#0055A5]">TECH</span><span className="ml-2 text-3xl font-bold text-white">VIETNAM</span></Link>
                        <p className="max-w-sm text-sm leading-7 text-slate-400">{isVN ? (footer.slogan_vi || "Chuyên gia kỹ thuật công nghiệp và giải pháp thiết bị toàn diện cho nhà máy.") : (footer.slogan_en || "Industrial engineering experts delivering complete equipment solutions for factories.")}</p>
                        <div className="mt-7 flex gap-3">
                            {socials.map((social) => <a key={social.label} href={social.href} {...(social.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={social.label} title={social.label} className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg shadow-sm ring-1 ring-white/20 transition-all duration-300 hover:scale-110 hover:ring-white/60 hover:shadow-[0_0_18px_rgba(255,255,255,0.25)]">{social.content}</a>)}
                        </div>
                    </div>

                    <div>
                        <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-white">{isVN ? "Dịch vụ" : "Services"}</h4>
                        <ul className="space-y-4">{services.map((item) => <li key={item}><Link href="/services" className="text-sm text-slate-400 transition-colors hover:text-[#C8102E]">{item}</Link></li>)}</ul>
                    </div>

                    <div>
                        <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-white">{isVN ? "Điều hướng" : "Navigation"}</h4>
                        <ul className="space-y-4">{navigation.map((item) => <li key={item.href}><Link href={item.href} className="text-sm text-slate-400 transition-colors hover:text-[#C8102E]">{item.label}</Link></li>)}</ul>
                    </div>

                    <div>
                        <h4 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-white">Newsletter</h4>
                        <p className="mb-5 text-sm leading-6 text-slate-400">{isVN ? "Đăng ký để nhận thông tin kỹ thuật mới nhất từ Maintech." : "Subscribe for the latest industrial updates from Maintech."}</p>
                        <form onSubmit={handleSubscribe} className="flex w-full border border-slate-700"><input type="email" required value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} placeholder={isVN ? "Email của bạn" : "Your email"} className="min-w-0 flex-1 bg-[#0a0f1d] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-[#C8102E]" /><button type="submit" disabled={subscribing} aria-label="Subscribe" className="bg-[#C8102E] px-4 text-lg font-bold text-white transition-colors hover:bg-[#A00D25] disabled:opacity-60 flex items-center justify-center">{subscribing ? <Loader2 size={18} className="animate-spin" /> : "→"}</button></form>
                        <div className="mt-7 space-y-4"><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-3 text-sm text-slate-300 transition-colors hover:text-[#C8102E]"><Phone size={18} className="text-[#C8102E]" />{phone}</a><a href={`mailto:${email}`} className="flex items-center gap-3 break-all text-sm text-slate-300 transition-colors hover:text-[#C8102E]"><Mail size={18} className="shrink-0 text-[#C8102E]" />{email}</a></div>
                    </div>
                </div>
                <div className="mt-14 flex w-full flex-col items-center justify-between gap-3 border-t border-slate-800 py-6 text-center text-slate-400 md:flex-row md:text-left">
                    <div className="space-y-1">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                            © {footer.copyright_year || "2026"} MAINTECH VIETNAM. {isVN ? "MỌI QUYỀN ĐƯỢC BẢO LƯU." : "ALL RIGHTS RESERVED."}
                        </p>
                        <p className="text-[11px] uppercase tracking-wider text-slate-500">
                            {isVN ? `MST: ${footer.tax_id || "3702888448"} | Đại diện: ${footer.representative_vi || "Nguyễn Đình Thanh"}` : `Tax ID: ${footer.tax_id || "3702888448"} | Representative: ${footer.representative_en || "Nguyen Dinh Thanh"}`}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500 md:justify-end">
                        <span className="text-slate-400">OEM: KALMAR • KONECRANES • BROMMA</span>
                        <span className="hidden sm:inline text-slate-700">|</span>
                        <span>{isVN ? "AN TOÀN HSE • ỨNG CỨU 24/7 (< 2 GIỜ)" : "HSE COMPLIANT • 24/7 RESPONSE (< 2 HRS)"}</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
