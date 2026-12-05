"use client";

import { Database, RefreshCw, Globe, BarChart3, Clock } from "lucide-react";

export default function AdminOfflineError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto my-8 max-w-xl rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <Database size={24} />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
            <Clock size={12} /> Lịch nghỉ máy chủ DB: 01:00 – 08:00
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Cơ sở dữ liệu ERP nội bộ đang tạm nghỉ
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Máy chủ PostgreSQL nội bộ (<code>192.168.1.111</code>) hiện đang tắt theo lịch tiết kiệm điện ban đêm (<strong>01:00 – 08:00 sáng</strong>). Toàn bộ dữ liệu CRM, Hợp đồng, Tài chính và Nhân sự sẽ tự động hoạt động lại lúc <strong>08:00 sáng</strong>.
          </p>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            ✅ Website công khai <strong>www.maintechvn.com.vn</strong> trên Vercel vẫn đang chạy <strong>24/7 bình thường</strong>, khách hàng vẫn truy cập và gửi yêu cầu liên hệ xuyên đêm.
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#a60d26]"
        >
          <RefreshCw size={14} /> Thử tải lại
        </button>
        <a
          href="https://www.maintechvn.com.vn"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Globe size={14} className="text-sky-600" /> Mở Website 24/7 ↗
        </a>
        <a
          href="https://clarity.microsoft.com/projects/view/zo8cm6vg5q/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <BarChart3 size={14} className="text-emerald-600" /> Xem Clarity ↗
        </a>
      </div>
    </div>
  );
}
