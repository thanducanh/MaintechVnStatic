"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Compass,
  ShieldCheck,
  Briefcase,
  Wallet,
  Users,
  Wrench,
  CheckCircle2,
  ArrowRight,
  Globe2,
  Building2,
  TrendingUp,
} from "lucide-react";

const DEPT_GUIDES = [
  {
    id: "director",
    name: "Giám đốc (5 phút mỗi sáng)",
    role: "SUPER_ADMIN / MANAGER",
    icon: ShieldCheck,
    color: "text-[#C8102E] bg-rose-50",
    tabs: ["Toàn bộ 4 nhóm tab"],
    steps: [
      "Mở Tổng quan (/admin) kiểm tra Biểu đồ Tài chính (Thực thu – Thực chi – Dòng tiền ròng 6 tháng) và Bảng chỉ số vận hành.",
      "Bấm Chuông thông báo 🔔 góc trên phải để rà soát nhanh 5 nhóm cảnh báo: Lịch bảo trì sắp tới, HĐ sắp hết hạn, Công nợ quá hạn, Giấy tờ/Chứng chỉ sắp hết hạn và Tin nhắn mới.",
      "Vào Giấy tờ & HĐ (/admin/documents) → tab Biểu mẫu chuẩn để duyệt hoặc cập nhật 6 mẫu hợp đồng chuẩn cho toàn công ty.",
      "Vào Tài khoản (/admin/users) để cấp/khóa tài khoản và phân quyền đúng từng phòng ban.",
    ],
    quickLink: { label: "Mở Tổng quan", href: "/admin" },
  },
  {
    id: "sales",
    name: "Phòng Kinh doanh (Sales)",
    role: "SALES",
    icon: Briefcase,
    color: "text-blue-600 bg-blue-50",
    tabs: ["Tổng quan", "Tin nhắn", "Khách hàng & HĐ", "Giấy tờ & HĐ", "Kho Ảnh S3"],
    steps: [
      "Mỗi sáng kiểm tra Tin nhắn (/admin/messages) lọc 'Chờ xử lý', gọi phản hồi khách trong 2–4 giờ rồi đánh dấu 'Đã xử lý'.",
      "Thêm khách hàng B2B mới vào Khách hàng & HĐ (/admin/crm → tab Khách hàng) với đầy đủ MST, địa chỉ cảng/nhà máy, người liên hệ.",
      "Vào Giấy tờ & HĐ → Biểu mẫu chuẩn → dùng mẫu HĐ Bảo trì (AMC) hoặc HĐ Dịch vụ Kỹ thuật → tự điền từ Khách hàng → tải Word/PDF gửi duyệt.",
      "Sau khi ký đóng dấu đỏ: chụp bản gốc tải lên MinIO S3, rồi tạo Hợp đồng tại /admin/crm kèm Ngày bảo trì kế tiếp & Kỹ sư phụ trách.",
    ],
    quickLink: { label: "Mở Khách hàng & HĐ", href: "/admin/crm" },
  },
  {
    id: "finance",
    name: "Phòng Kế toán (Finance)",
    role: "ACCOUNTANT",
    icon: Wallet,
    color: "text-emerald-600 bg-emerald-50",
    tabs: ["Tổng quan", "Tài chính", "Giấy tờ & HĐ", "Khách hàng & HĐ"],
    steps: [
      "Khi ký hợp đồng có tạm ứng 30%: vào Tài chính (/admin/finance) → bấm '+ Ghi Thu / Công nợ', gắn đúng Hợp đồng và chọn trạng thái.",
      "Mọi chi phí mua phụ tùng, công tác kỹ sư, lương thưởng, văn phòng: bấm '+ Ghi Chi phí' và gắn vào Hợp đồng để đo biên lợi nhuận từng dự án.",
      "Theo dõi thẻ Công nợ phải thu & Chuông cảnh báo; khi tiền về tài khoản, bấm 1 nút tích xanh (✓) để xác nhận đã thanh toán.",
      "Cuối tháng dùng bộ lọc theo Tháng và bấm 'Xuất Excel' để lưu sổ quỹ Thu – Chi đối chiếu ngân hàng.",
    ],
    quickLink: { label: "Mở Tài chính", href: "/admin/finance" },
  },
  {
    id: "hr",
    name: "Hành chính – Nhân sự (HR)",
    role: "HR",
    icon: Users,
    color: "text-indigo-600 bg-indigo-50",
    tabs: ["Tổng quan", "Nhân sự", "Giấy tờ & HĐ", "Kho Ảnh S3"],
    steps: [
      "Quản lý hồ sơ toàn bộ nhân viên tại Nhân sự (/admin/staff), tải ảnh chân dung lên S3. Chỉ bật icon Con mắt 👁️ cho Ban lãnh đạo & Kỹ sư chủ chốt để hiển thị ra Trang chủ.",
      "Cập nhật đầy đủ chứng chỉ hãng (Kalmar, Gottwald, Bromma...) và Chứng chỉ ATLĐ kèm Ngày hết hạn để Chuông tự nhắc trước 60 ngày.",
      "Dùng mẫu BM-03 (HĐ Lao động) & BM-04 (Cam kết Bảo mật NDA) tại /admin/documents → tự điền từ Nhân sự → tải Word in ký và tải ảnh bản gốc lưu lên S3.",
    ],
    quickLink: { label: "Mở Nhân sự", href: "/admin/staff" },
  },
  {
    id: "tech",
    name: "Phòng Kỹ thuật (Engineering)",
    role: "STAFF",
    icon: Wrench,
    color: "text-amber-600 bg-amber-50",
    tabs: ["Tổng quan", "Khách hàng & HĐ", "Kho Ảnh S3"],
    steps: [
      "Xem lịch bảo trì định kỳ sắp tới tại /admin/crm (lọc 'Lịch bảo trì sắp tới ≤ 14 ngày') để chuẩn bị nhân sự và vật tư.",
      "In sẵn Mẫu BM-05 (Biên bản Nghiệm thu & Bàn giao Kỹ thuật) mang ra hiện trường ký xác nhận với khách hàng.",
      "Chụp ảnh trước – sau bảo trì và biên bản nghiệm thu tải lên Kho Ảnh S3 (/admin/media) để lưu hồ sơ và chuyển Kế toán xuất hóa đơn.",
    ],
    quickLink: { label: "Mở Kho Ảnh S3", href: "/admin/media" },
  },
];

export default function TrainingHubClient() {
  const [activeTab, setActiveTab] = useState<"sop" | "strategy" | "map">("sop");
  const [selectedDept, setSelectedDept] = useState("director");

  const currentGuide = DEPT_GUIDES.find((d) => d.id === selectedDept) || DEPT_GUIDES[0];
  const GuideIcon = currentGuide.icon;

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#0B1221] p-5 text-white shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C8102E]/20 border border-[#C8102E]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#ff4d6d]">
            <ShieldCheck size={12} /> TÀI LIỆU NỘI BỘ BAN GIÁM ĐỐC &amp; QUẢN LÝ
          </div>
          <h2 className="mt-2 text-lg font-bold">
            Trung tâm Cẩm nang Vận hành &amp; Đào tạo Nhân sự Maintech
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Chỉ tài khoản Giám đốc (Super Admin) và Quản lý (Manager) mới xem được mục này.
          </p>
        </div>

        <div className="flex flex-wrap rounded-lg bg-white/10 p-1 text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("sop")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 transition-colors ${
              activeTab === "sop" ? "bg-[#C8102E] text-white shadow-xs" : "text-slate-300 hover:text-white"
            }`}
          >
            <BookOpen size={14} /> Quy trình &amp; Training
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("strategy")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 transition-colors ${
              activeTab === "strategy" ? "bg-[#C8102E] text-white shadow-xs" : "text-slate-300 hover:text-white"
            }`}
          >
            <Compass size={14} /> Chiến lược Công ty
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("map")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 transition-colors ${
              activeTab === "map" ? "bg-[#C8102E] text-white shadow-xs" : "text-slate-300 hover:text-white"
            }`}
          >
            <Globe2 size={14} /> Bản đồ Vận hành &amp; Cung ứng
          </button>
        </div>
      </div>

      {/* TAB 1: SOP & DEPARTMENT TRAINING */}
      {activeTab === "sop" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Department selector */}
          <div className="space-y-2 lg:col-span-4">
            {DEPT_GUIDES.map((dept) => {
              const Icon = dept.icon;
              const active = dept.id === selectedDept;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setSelectedDept(dept.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    active
                      ? "border-[#C8102E] bg-white shadow-sm ring-1 ring-[#C8102E]/20"
                      : "border-slate-200/80 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${dept.color}`}>
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 truncate">{dept.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">Vai trò: {dept.role}</div>
                  </div>
                </button>
              );
            })}

            {/* Standard Code Rules Card */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Quy ước đặt mã chuẩn toàn công ty
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                <li>• <b>Khách hàng:</b> <code className="rounded bg-slate-100 px-1.5 py-0.5">KH-001</code>, <code className="rounded bg-slate-100 px-1.5 py-0.5">KH-002</code></li>
                <li>• <b>Hợp đồng CRM:</b> <code className="rounded bg-slate-100 px-1.5 py-0.5">HD-2026-01</code></li>
                <li>• <b>Phiếu Thu / Chi:</b> <code className="rounded bg-slate-100 px-1.5 py-0.5">PT-...</code> / <code className="rounded bg-slate-100 px-1.5 py-0.5">PC-...</code></li>
                <li>• <b>Biểu mẫu / Hồ sơ:</b> <code className="rounded bg-slate-100 px-1.5 py-0.5">BM-01</code> / <code className="rounded bg-slate-100 px-1.5 py-0.5">HS-2026-001</code></li>
                <li>• <b>Nhân sự:</b> <code className="rounded bg-slate-100 px-1.5 py-0.5">MT-001</code>, <code className="rounded bg-slate-100 px-1.5 py-0.5">MT-002</code></li>
              </ul>
            </div>
          </div>

          {/* Right: Selected Department SOP Steps */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${currentGuide.color}`}>
                    <GuideIcon size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{currentGuide.name}</h3>
                    <p className="text-xs text-slate-500">
                      Các tab được cấp quyền: <b className="text-slate-700">{currentGuide.tabs.join(" • ")}</b>
                    </p>
                  </div>
                </div>
                <Link
                  href={currentGuide.quickLink.href}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {currentGuide.quickLink.label} <ArrowRight size={14} />
                </Link>
              </div>

              <div className="mt-5 space-y-3.5">
                {currentGuide.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C8102E] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-slate-700">{step}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
              <b>Nguyên tắc Ngày Chốt Mốc (Cut-off Date):</b> Khi mới đưa hệ thống vào chạy, không cần nhập lại hợp đồng/phiếu thu chi cũ đã hoàn tất từ trước — chỉ cần nhập <b>nhân sự đang làm việc, khách hàng ruột, hợp đồng còn hiệu lực và công nợ chưa thu</b>, sau đó áp dụng 100% cho mọi phát sinh mới.
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BUSINESS STRATEGY */}
      {activeTab === "strategy" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Building2 size={17} className="text-[#C8102E]" />
              1. Năng lực cốt lõi của Maintech Vietnam
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>Kỹ sư chuẩn hãng quốc tế:</b> Sở hữu chứng chỉ trực tiếp từ Kalmar, Gottwald, Bromma, PAT-Krüger, Hänel, Krones với 15–20+ năm thực chiến.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>Xử lý trọn gói Cơ – Thủy lực – Điện – PLC:</b> Giảm tối đa thời gian dừng máy (Downtime) tại cảng biển và nhà máy FDI.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>3 tầng dịch vụ chủ lực:</b> Hợp đồng bảo trì định kỳ AMC (nuôi dòng tiền đều) → Sửa chữa khẩn cấp (biên lãi cao) → Phụ tùng & Lắp đặt (doanh thu lớn, tạm ứng 30%).</span></li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Globe2 size={17} className="text-blue-600" />
              2. Thị trường Việt Nam &amp; Đông Nam Á
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-blue-600" /><span><b>Việt Nam:</b> Trọng tâm cụm cảng phía Nam (Cát Lái, SPCT, Cái Mép – Thị Vải, Cần Giờ) và cụm nhà máy F&amp;B / công nghiệp Bình Dương – Đồng Nai – Long An.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-blue-600" /><span><b>Đông Nam Á (SEA):</b> Campuchia (Sihanoukville, PPAP), Thái Lan, Malaysia đang thiếu kỹ sư thiết bị cảng trình độ cao → mô hình <i>Nhà cung cấp dịch vụ độc lập (ISP)</i> tiết kiệm 30–40% chi phí so với thuê chuyên gia hãng châu Âu.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-blue-600" /><span><b>Mở rộng an toàn:</b> Đi qua đối tác bản địa hoặc đơn vị EPC thay vì vội mở văn phòng tốn định phí.</span></li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <TrendingUp size={17} className="text-emerald-600" />
              3. Kiểm soát Dòng tiền &amp; Vốn xoay vòng
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>Nguyên tắc 3 quỹ:</b> Quỹ vận hành (3–6 tháng lương) • Quỹ xoay vòng vật tư dự án • Quỹ đào tạo &amp; thiết bị chẩn đoán (5–10% lợi nhuận).</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>Kỷ luật tạm ứng &amp; công nợ:</b> Hợp đồng lắp đặt/phụ tùng luôn có tạm ứng 30–40%; theo dõi sát công nợ 30–60 ngày ngay trên tab Tài chính.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>Tách bạch 3 chỉ số:</b> Doanh thu hợp đồng ≠ Lợi nhuận ≠ Tiền mặt thực thu (theo dõi hàng ngày trên Tổng quan).</span></li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users size={17} className="text-indigo-600" />
              4. Kiểm soát Nhân sự &amp; Chất lượng dịch vụ (SLA)
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-indigo-600" /><span><b>Giảm phụ thuộc cá nhân:</b> Chuẩn hóa Checklist bảo trì, lưu nhật ký sự cố và luôn bố trí 1 kỹ sư chính kèm 1 kỹ sư phụ để đào tạo kế cận.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-indigo-600" /><span><b>Cam kết SLA &amp; Biên bản nghiệm thu:</b> Phản hồi từ xa &lt; 2h, có mặt &lt; 24h; luôn có Biên bản nghiệm thu (BM-05) kèm ảnh trước–sau để tạo doanh thu phụ tùng tự nhiên.</span></li>
              <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-indigo-600" /><span><b>Pháp lý chặt chẽ:</b> 100% nhân sự ký HĐ Lao động (BM-03) + Cam kết bảo mật NDA (BM-04) + đủ thẻ ATLĐ &amp; bảo hiểm tai nạn.</span></li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: VISUAL VALUE CHAIN & SUPPLY MAP */}
      {activeTab === "map" && (
        <div className="space-y-4">
          {/* 6-Step Visual Flow */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Sơ đồ Chuỗi Giá Trị Khép Kín (Quảng bá → Đặt hàng → Lắp đặt → Tái ký AMC)
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {[
                { step: "01", title: "Quảng bá B2B", desc: "Google Maps, SEO ngách, LinkedIn, Đối tác EPC", bg: "bg-slate-900 text-white" },
                { step: "02", title: "Tiếp nhận Lead", desc: "Web -> Tin nhắn, Hotline, Zalo OA", bg: "bg-blue-600 text-white" },
                { step: "03", title: "Khảo sát & Báo giá", desc: "Đánh giá kỹ thuật, tính giá Man-day & vật tư", bg: "bg-indigo-600 text-white" },
                { step: "04", title: "Đặt hàng & Vận chuyển", desc: "OEM / OES / Gia công VN, gom đơn tối ưu cước", bg: "bg-amber-600 text-white" },
                { step: "05", title: "Lắp đặt & Nghiệm thu", desc: "Chuẩn bị 80% tại xưởng, ký Biên bản BM-05", bg: "bg-[#C8102E] text-white" },
                { step: "06", title: "Thu tiền & Tái ký AMC", desc: "Theo dõi Công nợ, ký Bảo trì định kỳ", bg: "bg-emerald-600 text-white" },
              ].map((s) => (
                <div key={s.step} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col justify-between">
                  <div>
                    <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-black ${s.bg}`}>
                      BƯỚC {s.step}
                    </span>
                    <div className="mt-2 text-xs font-bold text-slate-900">{s.title}</div>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* 3-Tier Sourcing */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Chiến lược 3 Tầng Nguồn Hàng (Uy tín &amp; Giá tối ưu)
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="font-bold text-slate-900">Tầng 1: Chính hãng OEM (Kalmar, Bromma, Gottwald, Krones)</div>
                  <p className="mt-1 text-slate-600">Mua qua đại lý cấp 1 Singapore / Malaysia / EU. Bắt buộc cho bo mạch PLC, cảm biến an toàn, linh kiện độc quyền.</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                  <div className="font-bold text-emerald-900">Tầng 2: Hãng gốc linh kiện OES (Tiết kiệm 25–45%)</div>
                  <p className="mt-1 text-emerald-800">Tra đúng Part Number mua thẳng từ Bosch Rexroth, Parker, Danfoss, Siemens, ABB, SKF, Volvo Penta → chất lượng tương đương OEM nhưng rẻ và nhanh hơn.</p>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3">
                  <div className="font-bold text-blue-900">Tầng 3: Gia công cơ khí chính xác tại VN (Tiết kiệm 50–70%)</div>
                  <p className="mt-1 text-blue-800">Puly, chốt ắc, bạc, ống tuy-ô thủy lực bấm đầu tại Bình Dương / TP.HCM → nhận hàng trong 1–3 ngày.</p>
                </div>
              </div>
            </div>

            {/* Shipping & Installation Optimization */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Tối ưu Vận chuyển, Quảng bá B2B &amp; Thời gian Lắp đặt
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
                <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#C8102E]" /><span><b>Quảng bá B2B không tốn tiền vô ích:</b> Tập trung Google Maps Bình Dương + SEO bài dự án thực tế + LinkedIn kết nối Technical/Maintenance Manager + đối tác EPC.</span></li>
                <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-amber-600" /><span><b>Vận chuyển 3 tốc độ:</b> Khẩn cấp đi Air Express (3–5 ngày, tính phí hỏa tốc); Bảo trì định kỳ gom đơn đi Air thường/Biển (tiết kiệm 40–60% cước); Vật tư tiêu hao trữ sẵn kho đệm Bình Dương.</span></li>
                <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span><b>Quy tắc Chuẩn bị 80% tại xưởng:</b> Đấu sẵn tủ điện, test phụ tùng trước khi ra cảng → rút ngắn 50% thời gian dừng máy cho khách và tăng số dự án làm được mỗi tháng.</span></li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
