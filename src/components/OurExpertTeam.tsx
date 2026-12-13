"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { Award, Cpu, ShieldCheck, Clock, ArrowRight, FileText } from "lucide-react";

export default function OurExpertTeam({ config }: { config?: any }) {
    const { language } = useLanguage();
    const isVN = language === "VN";
    const team = config?.team;
    const cssSize = (value: any, fallback: string) =>
        value == null || value === ""
            ? fallback
            : /^\d+(\.\d+)?$/.test(String(value))
            ? `${value}px`
            : String(value);
    const safeColor = (value: any, fallback: string) =>
        typeof value === "string" &&
        (/^#[0-9A-Fa-f]{3,8}$/.test(value) || /^(rgb|hsl)a?\(/.test(value))
            ? value
            : fallback;
    const textValue = (value: any, lang: "vi" | "en") =>
        value && typeof value === "object"
            ? String(value[lang] ?? value.vi ?? value.en ?? "")
            : String(value ?? "");

    const badgeText =
        textValue(isVN ? team?.badge_vi : team?.badge_en || team?.badge_vi, isVN ? "vi" : "en") ||
        (isVN ? "ĐỘI NGŨ CHUYÊN GIA" : "EXPERT TEAM");
    const titleText =
        textValue(isVN ? team?.title_vi : team?.title_en || team?.title_vi, isVN ? "vi" : "en") ||
        (isVN ? "NĂNG LỰC NHÂN SỰ" : "ENGINEERING CAPABILITY");

    const pillars = isVN
        ? [
              {
                  icon: Award,
                  title: "15–20+ Năm thực chiến",
                  desc: "Kỹ sư trưởng & chuyên gia dày dạn kinh nghiệm trong lĩnh vực thiết bị cảng biển, cầu trục và dây chuyền công nghiệp.",
              },
              {
                  icon: ShieldCheck,
                  title: "Đào tạo chuẩn hãng OEM",
                  desc: "Sở hữu chứng chỉ đào tạo trực tiếp từ Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel và Krones.",
              },
              {
                  icon: Cpu,
                  title: "Làm chủ Cơ – Điện – PLC",
                  desc: "Chẩn đoán sự cố chuyên sâu, đại tu trọn gói cơ khí – thủy lực – biến tần và tích hợp hệ thống tự động hóa.",
              },
              {
                  icon: Clock,
                  title: "Ứng cứu hiện trường 24/7",
                  desc: "Tuân thủ nghiêm ngặt tiêu chuẩn an toàn HSE, sẵn sàng hỗ trợ kỹ thuật trực tiếp tại cảng và nhà máy.",
              },
          ]
        : [
              {
                  icon: Award,
                  title: "15–20+ Years Field Experience",
                  desc: "Chief engineers and specialists with deep hands-on expertise in port machinery, cranes, and industrial plants.",
              },
              {
                  icon: ShieldCheck,
                  title: "OEM-Certified Training",
                  desc: "Directly certified by world-leading OEMs including Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, and Krones.",
              },
              {
                  icon: Cpu,
                  title: "Full Mechanical, Electrical & PLC Mastery",
                  desc: "Advanced fault diagnostics, turnkey mechanical–hydraulic–drive overhauls, and automation optimization.",
              },
              {
                  icon: Clock,
                  title: "24/7 On-Site Rapid Response",
                  desc: "Strict international HSE compliance with rapid engineering dispatch directly to ports and factories.",
              },
          ];

    return (
        <section id="expert-team" className="bg-[#f8fafc] py-20 lg:py-28">
            <div className="mx-auto max-w-screen-2xl px-6 md:px-12 lg:px-16">
                <div className="mx-auto mb-12 max-w-3xl text-center px-4">
                    <span
                        style={{
                            color: "#C8102E",
                            fontSize: team?.badge_size ? cssSize(team.badge_size, "14px") : undefined,
                        }}
                        className="mb-2 block text-center text-xs font-bold uppercase tracking-wider md:text-sm"
                    >
                        {badgeText}
                    </span>
                    <h2
                        style={{
                            color: safeColor(team?.title_color, "#0B1221"),
                            fontSize: team?.title_size ? cssSize(team.title_size, "") : undefined,
                        }}
                        className="mt-4 text-3xl md:text-[40px] font-black uppercase leading-tight break-words"
                    >
                        {titleText}
                    </h2>
                </div>

                {/* Executive Overview Card (replaces individual member cards) */}
                <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200/90 bg-white p-7 sm:p-10 shadow-sm">
                    <div className="border-l-4 border-[#C8102E] pl-5 sm:pl-6">
                        <p className="text-base sm:text-lg leading-relaxed text-slate-700 font-medium">
                            {isVN
                                ? "Maintech Vietnam quy tụ đội ngũ kỹ sư trưởng và chuyên gia kỹ thuật giàu kinh nghiệm thực chiến trong lĩnh vực thiết bị cảng biển, cầu trục nâng hạ và dây chuyền công nghiệp. Được đào tạo bài bản trực tiếp từ các hãng OEM hàng đầu thế giới (Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, Krones), đội ngũ của chúng tôi làm chủ toàn diện từ chẩn đoán PLC – biến tần, đại tu cơ – điện – thủy lực đến triển khai vận hành an toàn theo chuẩn HSE quốc tế, đảm bảo tiến độ và hiệu suất tối đa cho mọi dự án."
                                : "Maintech Vietnam brings together chief engineers and technical specialists with extensive hands-on expertise in port machinery, heavy lifting cranes, and industrial production lines. Directly trained by leading global OEMs (Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, Krones), our team masters PLC and drive diagnostics, mechanical–electrical–hydraulic overhauls, and HSE-compliant field execution to ensure maximum uptime and reliability for every project."}
                        </p>
                    </div>

                    <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {pillars.map((item, idx) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={idx}
                                    className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 transition hover:border-[#C8102E]/30 hover:bg-white hover:shadow-sm"
                                >
                                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-[#C8102E]">
                                        <Icon size={20} />
                                    </div>
                                    <h3 className="text-sm font-extrabold text-slate-900">
                                        {item.title}
                                    </h3>
                                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                        {item.desc}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/profile"
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-800 transition hover:border-[#C8102E] hover:text-[#C8102E]"
                        >
                            <FileText size={15} />
                            {isVN ? "Xem Hồ sơ năng lực (PDF)" : "Company Profile (PDF)"}
                        </Link>
                        <Link
                            href="/contact"
                            className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#a60d26]"
                        >
                            {isVN ? "Liên hệ đội ngũ kỹ thuật" : "Contact Our Engineers"}
                            <ArrowRight size={15} />
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
