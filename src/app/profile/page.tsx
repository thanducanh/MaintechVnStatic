// 📍 File: src/app/profile/page.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
    ArrowLeft,
    Printer,
    Globe,
    Phone,
    Mail,
    MapPin,
    ShieldCheck,
    Award,
    Building2,
    Wrench,
    CheckCircle2,
    Briefcase,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { caseStudies } from "@/data/case-studies";

const leadershipTeam = [
    {
        name: "Nguyễn Đình Thanh",
        initials: "ĐT",
        role_vi: "Tổng Giám đốc (CEO)",
        role_en: "Chief Executive Officer (CEO)",
        exp_vi: "Hơn 20 năm kinh nghiệm quản trị kỹ thuật, thiết bị cảng biển và hệ thống nâng hạ.",
        exp_en: "20+ years in technical management, port equipment, and industrial lifting systems.",
        image: "/uploads/services/ceo-maintech.png",
        certs: [
            "PAT-Krüger Crane Systems Maintenance (2015)",
            "Hänel Service & Product Training (2015)",
            "Kalmar RTG E-One Advanced Level (2011)",
            "Bromma Spreader, PLC & SCS2 System (2009)",
        ],
    },
    {
        name: "Trịnh Hoàn Vũ",
        initials: "HV",
        role_vi: "Kỹ sư trưởng (Chief Engineer)",
        role_en: "Chief Engineer",
        exp_vi: "Hơn 18 năm kinh nghiệm lắp đặt, bảo trì cẩu bờ MHC Gottwald, cẩu RTG Kalmar và dây chuyền F&B Krones.",
        exp_en: "18+ years in Gottwald MHC cranes, Kalmar RTG cranes, and Krones F&B production lines.",
        image: "",
        certs: [
            "Krones E-Learning & F&B Line Systems (2015)",
            "Gottwald Mobile Harbour Crane Advanced (2010)",
            "Kalmar DRF 450-60S5K & DCE 80-45E (2006)",
            "Kalmar Rubber Tyred Gantry Crane (2000)",
        ],
    },
    {
        name: "Thân Đức Anh",
        initials: "ĐA",
        role_vi: "Quản lý Hệ thống & Điều phối Dự án",
        role_en: "Systems & Project Coordinator",
        exp_vi: "Phụ trách hạ tầng mạng, quản trị hệ thống máy chủ, ERP và điều phối tiến độ dự án kỹ thuật B2B.",
        exp_en: "Manages IT & network infrastructure, ERP administration, and B2B technical project coordination.",
        image: "",
        certs: [
            "Cisco Certified Network Associate (CCNA) — Cisco",
            "Cisco Certified Network Professional (CCNP) — Cisco",
            "Microsoft Certified Solutions Associate (MCSA) — Microsoft",
        ],
    },
];

const certificateShowcase = [
    { title: "PAT-Krüger Crane Systems (2015)", img: "/uploads/certificates/certificate-9.png" },
    { title: "Bromma Spreader & PLC (2009)", img: "/uploads/certificates/certificate-10.png" },
    { title: "Gottwald MHC Advanced (2010)", img: "/uploads/certificates/certificate-11.png" },
    { title: "Kalmar RTG E-One (2011)", img: "/uploads/certificates/certificate-12.png" },
    { title: "Hänel Service Training (2015)", img: "/uploads/certificates/certificate-13.png" },
    { title: "Krones Technical Training (2015)", img: "/uploads/certificates/certificate-6.png" },
];

const partnerLogos = [
    { name: "SPCT", img: "/uploads/partners/1778230146920_partner_SPCT.png" },
    { name: "Tân Cảng Logistics", img: "/uploads/partners/1778230147102_partner_TanCangLogistic.jpg" },
    { name: "Tân Cảng Warehousing", img: "/uploads/partners/1778230147287_partner_TanCangWarehousing.jpg" },
    { name: "TH true MILK", img: "/uploads/partners/1778230147433_partner_THtrueMILK2.png" },
    { name: "LC Foods", img: "/uploads/partners/1778230146299_partner_lcfoods.jpg" },
    { name: "Rieckermann", img: "/uploads/partners/1778230146608_partner_rieckermann.jpg" },
    { name: "SITC", img: "/uploads/partners/1778230146769_partner_SITC.png" },
    { name: "PPAP", img: "/uploads/partners/1778230146452_partner_PPAP.png" },
];

export default function CompanyProfilePage() {
    const { language, setLanguage } = useLanguage();
    const [printing, setPrinting] = useState(false);
    const isVN = language === "VN";

    const handlePrintPdf = () => {
        setPrinting(true);
        setTimeout(() => {
            window.print();
            setPrinting(false);
        }, 120);
    };

    return (
        <div className="min-h-screen bg-slate-200 pb-16 text-slate-900 print:bg-white print:pb-0">
            <style>{`
                @page { size: A4; margin: 12mm; }
                @media print {
                    body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .a4-sheet { box-shadow: none !important; margin: 0 !important; width: 100% !important; max-width: none !important; border-radius: 0 !important; page-break-after: always; }
                    .a4-sheet:last-child { page-break-after: auto; }
                }
            `}</style>

            {/* Sticky Action Bar (hidden when printing PDF) */}
            <header className="sticky top-0 z-50 border-b border-slate-300 bg-[#0B1221]/95 text-white shadow-md backdrop-blur-md print:hidden">
                <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            {isVN ? "Về Trang chủ" : "Back to Home"}
                        </Link>
                        <div className="hidden sm:block">
                            <p className="text-xs font-bold uppercase tracking-wider text-white">
                                {isVN ? "Hồ sơ Năng lực (Company Profile)" : "Company Profile (A4 PDF)"}
                            </p>
                            <p className="text-[11px] text-slate-300">
                                CÔNG TY TNHH MAINTECH VIETNAM • MST: 3702888448
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setLanguage(isVN ? "EN" : "VN")}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20"
                        >
                            <Globe className="h-3.5 w-3.5" />
                            {isVN ? "VN → EN" : "EN → VN"}
                        </button>
                        <button
                            type="button"
                            onClick={handlePrintPdf}
                            disabled={printing}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-[#A00D25]"
                        >
                            <Printer className="h-4 w-4" />
                            {isVN ? "Tải / In PDF (Chuẩn A4)" : "Download / Print A4 PDF"}
                        </button>
                    </div>
                </div>
            </header>

            <div className="mx-auto mt-6 flex max-w-[210mm] flex-col gap-6 px-3 sm:px-0 print:mt-0 print:gap-0">
                {/* ================= TRANG 1: BÌA & THÔNG TIN PHÁP LÝ ================= */}
                <section className="a4-sheet overflow-hidden rounded-xl bg-white shadow-xl">
                    {/* Hero Cover Banner */}
                    <div className="relative bg-[#0B1221] px-8 py-10 text-white sm:px-10">
                        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-[#C8102E]/25 to-transparent" />
                        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-6">
                            <div className="flex items-center gap-3">
                                <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-white p-1.5">
                                    <Image
                                        src="/images/site-logo-maintech.png"
                                        alt="Maintech Vietnam Logo"
                                        fill
                                        className="object-contain p-1"
                                    />
                                </div>
                                <div>
                                    <div className="text-xl font-black tracking-tight">
                                        <span className="text-[#ff2a4b]">MAIN</span>
                                        <span className="text-[#38bdf8]">TECH</span>{" "}
                                        <span className="text-white">VIETNAM</span>
                                    </div>
                                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-300">
                                        Industrial &amp; Port Engineering Solutions
                                    </p>
                                </div>
                            </div>
                            <div className="rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-right">
                                <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-300">
                                    {isVN ? "Ấn bản chính thức" : "Official Edition"}
                                </p>
                                <p className="text-sm font-black text-white">COMPANY PROFILE 2026</p>
                            </div>
                        </div>

                        <div className="relative z-10 mt-8">
                            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff4d6a]">
                                {isVN ? "HỒ SƠ NĂNG LỰC DOANH NGHIỆP" : "CORPORATE CAPABILITY PROFILE"}
                            </p>
                            <h1 className="mt-2 text-2xl font-black leading-tight text-white sm:text-3xl">
                                {isVN
                                    ? "ĐỐI TÁC KỸ THUẬT TIN CẬY CHO THIẾT BỊ CẢNG BIỂN, NÂNG HẠ & CÔNG NGHIỆP"
                                    : "TRUSTED ENGINEERING PARTNER FOR PORT, LIFTING & INDUSTRIAL SYSTEMS"}
                            </h1>
                            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                                {isVN
                                    ? "Maintech Vietnam quy tụ đội ngũ kỹ sư trưởng và chuyên gia được đào tạo trực tiếp từ các hãng OEM hàng đầu thế giới (Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, Krones), cung cấp giải pháp bảo trì, đại tu, lắp đặt và phụ tùng chính hãng 24/7."
                                    : "Maintech Vietnam brings together OEM-certified chief engineers and specialists (Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, Krones), delivering 24/7 maintenance, overhaul, installation, and genuine spare parts."}
                            </p>
                        </div>
                    </div>

                    {/* Legal & Company Info Grid */}
                    <div className="p-8 sm:p-10">
                        <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#C8102E]">
                            <Building2 className="h-4 w-4" />
                            <span>{isVN ? "1. Thông tin Pháp lý & Tổng quan" : "1. Corporate & Legal Information"}</span>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm sm:grid-cols-2">
                            <div>
                                <p className="text-[11px] font-bold uppercase text-slate-500">
                                    {isVN ? "Tên doanh nghiệp" : "Legal Name"}
                                </p>
                                <p className="mt-0.5 font-bold text-slate-900">CÔNG TY TNHH MAINTECH VIETNAM</p>
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase text-slate-500">
                                    {isVN ? "Mã số thuế (Tax Code)" : "Tax Identification Number"}
                                </p>
                                <p className="mt-0.5 font-mono font-bold text-[#C8102E]">3702888448</p>
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase text-slate-500">
                                    {isVN ? "Đại diện pháp luật" : "Legal Representative"}
                                </p>
                                <p className="mt-0.5 font-semibold text-slate-900">
                                    Ông Nguyễn Đình Thanh — {isVN ? "Tổng Giám đốc (CEO)" : "CEO"}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase text-slate-500">
                                    {isVN ? "Hotline 24/7 & Zalo" : "24/7 Hotline & Zalo"}
                                </p>
                                <p className="mt-0.5 font-bold text-slate-900">+84 918 458 399</p>
                            </div>
                            <div className="sm:col-span-2">
                                <p className="text-[11px] font-bold uppercase text-slate-500">
                                    {isVN ? "Trụ sở chính" : "Headquarters"}
                                </p>
                                <p className="mt-0.5 font-medium text-slate-800">
                                    TP. Thuận An, Tỉnh Bình Dương, Việt Nam
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase text-slate-500">Email</p>
                                <p className="mt-0.5 font-medium text-slate-800">maintechvietnam@gmail.com</p>
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase text-slate-500">Website</p>
                                <p className="mt-0.5 font-medium text-slate-800">https://www.maintechvn.com.vn</p>
                            </div>
                        </div>

                        {/* Core Services */}
                        <div className="mt-7 flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#C8102E]">
                            <Wrench className="h-4 w-4" />
                            <span>{isVN ? "2. Lĩnh vực Hoạt động Cốt lõi" : "2. Core Engineering Services"}</span>
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            {[
                                {
                                    title_vi: "Thiết kế, Lắp đặt & Bảo trì Thiết bị Cảng biển",
                                    title_en: "Port Equipment Installation & Maintenance",
                                    desc_vi:
                                        "Cẩu RTG, RMG, cẩu bờ MHC Gottwald, xe nâng container Reach Stacker, Empty Stacker, khung chụp Bromma và hệ thống an toàn PAT-Krüger.",
                                    desc_en:
                                        "RTG/RMG cranes, Gottwald MHC cranes, Reach Stackers, Empty Handlers, Bromma spreaders, and PAT-Krüger safety systems.",
                                },
                                {
                                    title_vi: "Bảo trì Dây chuyền Nhà máy F&B & Công nghiệp",
                                    title_en: "F&B & Industrial Plant Maintenance",
                                    desc_vi:
                                        "Dây chuyền chiết rót – đóng gói Krones, tự động hóa PLC/Biến tần, hệ thống khí nén – thủy lực và kho lưu trữ thông minh Hänel.",
                                    desc_en:
                                        "Krones filling & packaging lines, PLC/VFD automation, hydraulic-pneumatic systems, and Hänel vertical lift storage.",
                                },
                                {
                                    title_vi: "Thiết kế & Cải tạo Thiết bị Nâng hạ Kho xưởng",
                                    title_en: "Industrial Lifting & Crane Modernization",
                                    desc_vi:
                                        "Cầu trục dầm đơn/đôi, nâng cấp tủ biến tần chống lắc tải, kiểm định an toàn và tối ưu điện năng tiêu thụ cho kho bãi logistics.",
                                    desc_en:
                                        "Overhead cranes, VFD anti-sway control modernization, load safety certification, and warehouse energy optimization.",
                                },
                                {
                                    title_vi: "Gói Bảo trì Định kỳ (AMC) & Ứng cứu Sự cố 24/7",
                                    title_en: "Annual Maintenance Contracts (AMC) & 24/7 SLA",
                                    desc_vi:
                                        "Cam kết thời gian phản hồi nhanh, chẩn đoán lỗi tận gốc, cung cấp phụ tùng chính hãng và đào tạo đội vận hành tại chỗ.",
                                    desc_en:
                                        "Rapid SLA response, root-cause diagnostics, genuine OEM spare parts supply, and on-site operator technical training.",
                                },
                            ].map((item, idx) => (
                                <div key={idx} className="rounded-xl border border-slate-200 p-4">
                                    <div className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]" />
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-900">
                                                {isVN ? item.title_vi : item.title_en}
                                            </h3>
                                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                                {isVN ? item.desc_vi : item.desc_en}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ================= TRANG 2: ĐỘI NGŨ CHUYÊN GIA & CHỨNG CHỈ OEM ================= */}
                <section className="a4-sheet rounded-xl bg-white p-8 shadow-xl sm:p-10">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#C8102E]">
                            <ShieldCheck className="h-4 w-4" />
                            <span>
                                {isVN ? "3. Đội ngũ Chuyên gia & Chứng chỉ Hãng OEM" : "3. Leadership & OEM Certifications"}
                            </span>
                        </div>
                        <span className="text-xs font-bold text-slate-400">MAINTECH VIETNAM</span>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3.5">
                        {leadershipTeam.map((member) => (
                            <div
                                key={member.name}
                                className="flex gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                            >
                                <div className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-[#0B1221] text-white">
                                    {member.image ? (
                                        <Image
                                            src={member.image}
                                            alt={member.name}
                                            fill
                                            className="object-cover object-top"
                                        />
                                    ) : (
                                        <span className="text-lg font-black tracking-wider text-white">
                                            {member.initials}
                                        </span>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <h3 className="text-sm font-extrabold text-slate-900">{member.name}</h3>
                                        <p className="text-[11px] font-bold uppercase text-[#C8102E]">
                                            {isVN ? member.role_vi : member.role_en}
                                        </p>
                                    </div>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                        {isVN ? member.exp_vi : member.exp_en}
                                    </p>
                                    <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-0.5 text-[11px] font-medium text-slate-700 sm:grid-cols-2">
                                        {member.certs.map((c) => (
                                            <li key={c}>
                                                • {c}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Visual OEM Certificates Grid */}
                    <div className="mt-7 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
                        <Award className="h-4 w-4 text-[#C8102E]" />
                        <span>
                            {isVN
                                ? "Bằng cấp & Chứng chỉ Đào tạo Chuyên sâu từ Hãng Quốc tế"
                                : "Verified International OEM Training Certificates"}
                        </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-3">
                        {certificateShowcase.map((cert) => (
                            <div
                                key={cert.title}
                                className="overflow-hidden rounded-lg border border-slate-200 bg-white p-2 text-center"
                            >
                                <div className="relative h-24 w-full bg-slate-50">
                                    <Image
                                        src={cert.img}
                                        alt={cert.title}
                                        fill
                                        className="object-contain p-1"
                                    />
                                </div>
                                <p className="mt-1.5 truncate text-[10px] font-bold text-slate-700">
                                    {cert.title}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ================= TRANG 3: DỰ ÁN TIÊU BIỂU & ĐỐI TÁC ================= */}
                <section className="a4-sheet rounded-xl bg-white p-8 shadow-xl sm:p-10">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#C8102E]">
                            <Briefcase className="h-4 w-4" />
                            <span>{isVN ? "4. Dự án Thực tế Tiêu biểu" : "4. Featured Engineering Projects"}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-400">MAINTECH VIETNAM</span>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {caseStudies.map((cs, idx) => (
                            <div
                                key={cs.id}
                                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                            >
                                <div className="flex items-center justify-between border-b-2 border-[#C8102E] bg-[#0B1221] px-4 py-2.5 text-white">
                                    <span className="rounded bg-[#C8102E] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                        {isVN ? cs.categoryLabel_vi : cs.categoryLabel_en}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-300">
                                        HS-0{idx + 1} • {cs.year}
                                    </span>
                                </div>
                                <div className="p-4">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">
                                        {isVN ? cs.location_vi : cs.location_en}
                                    </p>
                                    <h3 className="mt-1 text-xs font-extrabold leading-snug text-[#071b49]">
                                        {isVN ? cs.title_vi : cs.title_en}
                                    </h3>
                                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                                        {isVN ? cs.result_vi : cs.result_en}
                                    </p>
                                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                                        {cs.equipmentBrands.map((b) => (
                                            <span
                                                key={b}
                                                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                                            >
                                                {b}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Partner Logos */}
                    <div className="mt-7 border-t border-slate-200 pt-5">
                        <p className="text-xs font-black uppercase tracking-wider text-slate-800">
                            {isVN ? "5. Khách hàng & Đối tác Tiêu biểu" : "5. Key Clients & Strategic Partners"}
                        </p>
                        <div className="mt-3 grid grid-cols-4 gap-3">
                            {partnerLogos.map((p) => (
                                <div
                                    key={p.name}
                                    className="flex h-14 items-center justify-center rounded-lg border border-slate-200 bg-white p-2"
                                >
                                    <div className="relative h-full w-full">
                                        <Image
                                            src={p.img}
                                            alt={p.name}
                                            fill
                                            className="object-contain"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer Contact Strip */}
                    <div className="mt-7 rounded-xl bg-[#0B1221] p-5 text-white">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <p className="text-xs font-black uppercase tracking-wider text-[#ff4d6a]">
                                    {isVN ? "LIÊN HỆ KHẢO SÁT & BÁO GIÁ 24/7" : "24/7 TECHNICAL SURVEY & QUOTATION"}
                                </p>
                                <p className="mt-1 text-sm font-bold text-white">CÔNG TY TNHH MAINTECH VIETNAM</p>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs text-slate-200">
                                <span className="inline-flex items-center gap-1.5 font-bold">
                                    <Phone className="h-3.5 w-3.5 text-[#ff4d6a]" /> +84 918 458 399
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Mail className="h-3.5 w-3.5 text-[#38bdf8]" /> maintechvietnam@gmail.com
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-emerald-400" /> Thuận An, Bình Dương
                                </span>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
