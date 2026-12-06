import Link from "next/link";
import { Metadata } from "next";
import { ArrowLeft, Calendar, Clock, Phone, FileDown, BookOpen, ArrowRight } from "lucide-react";
import { articles as staticArticles } from "@/data/site-content";

export async function generateStaticParams() {
  return staticArticles.map((article: any) => ({
    slug: String(article.slug),
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article: any = staticArticles.find((a: any) => String(a.slug) === slug) || staticArticles[0];
  return {
    title: `${article?.title || "Cẩm nang kỹ thuật"} | Maintech Vietnam`,
    description: article?.summary || "Kiến thức và giải pháp bảo trì thiết bị cảng biển & nhà máy công nghiệp từ Maintech Vietnam.",
  };
}

export default async function BlogSinglePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article: any = staticArticles.find((a: any) => String(a.slug) === slug) || staticArticles[0];
  const otherArticles = staticArticles.filter((a: any) => String(a.slug) !== String(article.slug));

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] font-sans text-slate-700">
      {/* Clean Corporate Article Header */}
      <section className="bg-[#0B1221] pt-32 pb-16 text-white">
        <div className="mx-auto max-w-6xl px-6 md:px-10">
          <Link
            href="/news"
            className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300 transition hover:text-white"
          >
            <ArrowLeft size={14} /> Quay lại Cẩm nang kỹ thuật
          </Link>

          <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-300">
            <span className="rounded bg-[#C8102E] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              CẨM NANG KỸ THUẬT MAINTECH
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} className="text-[#ff4d6a]" />
              {formatDate(article.createdAt)}
            </span>
            {article.readTime && (
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} className="text-[#ff4d6a]" />
                {article.readTime}
              </span>
            )}
          </div>

          <h1 className="max-w-4xl text-2xl font-black leading-tight text-white md:text-4xl">
            {article.title}
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
            {article.summary}
          </p>
        </div>
      </section>

      {/* Main Content + B2B Sidebar */}
      <section className="py-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 md:px-10 lg:grid-cols-3">
          {/* Article Body */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:col-span-2">
            <div
              className="prose prose-slate max-w-none prose-headings:font-extrabold prose-headings:text-slate-900 prose-h3:mt-7 prose-h3:text-lg prose-p:leading-relaxed prose-li:leading-relaxed"
              dangerouslySetInnerHTML={{ __html: article.content || `<p>${article.summary}</p>` }}
            />

            {Array.isArray(article.tags) && article.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-6">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Chủ đề:</span>
                {article.tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-[#C8102E]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Engineering Team Attribution */}
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                Biên soạn bởi Đội ngũ Kỹ sư Maintech Vietnam
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Tổng hợp từ kinh nghiệm thực tế triển khai bảo trì phòng ngừa (AMC), đại tu cẩu giàn RTG/MHC, hệ thống điện PLC – biến tần và dây chuyền nhà máy F&amp;B tại Việt Nam.
              </p>
            </div>
          </article>

          {/* Right Sidebar */}
          <aside className="space-y-6">
            {/* Direct Engineering Support Box */}
            <div className="rounded-2xl border border-slate-200 bg-[#0B1221] p-6 text-white shadow-sm">
              <span className="inline-block rounded bg-[#C8102E] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                Hỗ trợ kỹ thuật 24/7
              </span>
              <h3 className="mt-3 text-lg font-extrabold leading-snug">
                Cần khảo sát hoặc báo giá bảo trì thiết bị?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Đội kỹ sư chứng chỉ OEM (Kalmar, Konecranes, Bromma, PAT-Krüger) sẵn sàng phản hồi trong vòng 2 giờ.
              </p>
              <div className="mt-5 space-y-2.5">
                <a
                  href="tel:+84918458399"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#a60d26]"
                >
                  <Phone size={14} /> Hotline: 0918 458 399
                </a>
                <Link
                  href="/profile"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/20"
                >
                  <FileDown size={14} /> Tải Hồ sơ năng lực (PDF)
                </Link>
              </div>
            </div>

            {/* Other Guides */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-900">
                <BookOpen size={15} className="text-[#C8102E]" /> Bài viết kỹ thuật khác
              </h3>
              <div className="space-y-4">
                {otherArticles.map((other: any) => (
                  <Link
                    key={other.slug}
                    href={`/news/${other.slug}`}
                    className="group block border-b border-slate-100 pb-4 last:border-b-0 last:pb-0"
                  >
                    <h4 className="text-sm font-bold leading-snug text-slate-800 transition-colors group-hover:text-[#C8102E]">
                      {other.title}
                    </h4>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{formatDate(other.createdAt)}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#C8102E]">
                        Đọc <ArrowRight size={12} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
