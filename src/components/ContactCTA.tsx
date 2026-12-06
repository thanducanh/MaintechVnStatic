"use client";

import Link from "next/link";
import { ArrowRight, FileDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function ContactCTA({ data }: { data?: any }) {
  const { language } = useLanguage();
  const en = language === "EN";
  const text = (vi: any, valueEn: any, fallbackVi: string, fallbackEn = fallbackVi) => String((en ? valueEn || fallbackEn : vi || fallbackVi) || fallbackVi);
  const title = data?.cta_title || data?.cta_title_en
    ? text(data?.cta_title, data?.cta_title_en, "Sẵn sàng đồng hành cùng doanh nghiệp", "Ready to partner with your plant")
    : [text(data?.cta_title_line1, data?.cta_title_line1_en, "Cần khảo sát kỹ thuật hoặc", "Need a technical survey or"), text(data?.cta_title_line2, data?.cta_title_line2_en, "báo giá bảo trì định kỳ?", "AMC maintenance quotation?")].filter(Boolean).join(" ");

  return (
    <section className="border-t border-slate-200 bg-white px-6 py-20 text-center md:px-12 lg:px-24">
      <div className="mx-auto flex max-w-4xl flex-col items-center">
        <p className="mb-3 block text-center text-xs font-bold uppercase tracking-[0.22em] text-[#C8102E]">
          {text(data?.cta_badge, data?.cta_badge_en, "Đồng hành cùng Maintech Vietnam", "Partner with Maintech Vietnam")}
        </p>
        <h2 className="text-2xl font-black uppercase leading-tight tracking-tight text-[#071b49] sm:text-3xl md:text-4xl">
          {title}
        </h2>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-500 md:text-base">
          {text(data?.cta_desc, data?.cta_desc_en, "Đội ngũ kỹ sư của chúng tôi sẵn sàng khảo sát hiện trường, tư vấn phương án tối ưu và phản hồi báo giá trong vòng 24 giờ làm việc.", "Our engineering team is ready for site surveys, tailored technical proposals and quotation turnaround within 24 business hours.")}
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link href={data?.cta_btn_link || "/contact"} className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#C8102E] px-8 py-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#a80d26] hover:shadow-lg">
            {text(data?.cta_btn_text, data?.cta_btn_text_en, "Gửi yêu cầu báo giá", "Request a quotation")}
            <ArrowRight size={15} />
          </Link>
          <Link href="/profile" className="inline-flex items-center justify-center gap-2 rounded-sm border border-slate-300 bg-white px-7 py-4 text-xs font-bold uppercase tracking-wider text-[#071b49] transition hover:border-[#071b49] hover:bg-slate-50">
            <FileDown size={15} />
            {en ? "Company Profile (PDF)" : "Hồ sơ năng lực (PDF)"}
          </Link>
        </div>
      </div>
    </section>
  );
}
