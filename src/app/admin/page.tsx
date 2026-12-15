import { getSession } from "@/actions/auth";
import { cleanupTrash } from "@/actions/contact";
import { ensureInitialStaffSeed } from "@/actions/staff";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Users, Mail, Eye, Award, PenTool, ArrowRight } from "lucide-react";
import { startOfDay, startOfMonth, startOfYear, subDays, subMonths, format } from "date-fns";
import DashboardChartsClient from "./DashboardChartsClient";

export const dynamic = "force-dynamic";

let lastMaintenanceAt = 0;
const MAINTENANCE_INTERVAL_MS = 15 * 60 * 1000; // Run trash cleanup & seed check at most every 15 mins

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  // Dashboard is strictly restricted to Executive / High-level accounts (Super Admin & Manager)
  const u = session.user;
  const isExecutive =
    u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";
  if (!isExecutive) {
    const perms = String(u?.permissions || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const routeMap: Record<string, string> = {
      messages: "/admin/messages",
      crm: "/admin/crm",
      documents: "/admin/documents",
      finance: "/admin/finance",
      staff: "/admin/staff",
      media: "/admin/media",
      trash: "/admin/trash",
    };
    const firstAllowed = perms.map((p) => routeMap[p]).find(Boolean) || "/admin/messages";
    redirect(firstAllowed);
  }

  const now = new Date();
  if (Date.now() - lastMaintenanceAt > MAINTENANCE_INTERVAL_MS) {
    lastMaintenanceAt = Date.now();
    await Promise.all([cleanupTrash(), ensureInitialStaffSeed()]);
  }

  const sevenDaysAgo = startOfDay(subDays(now, 6));
  const sixMonthsAgo = startOfMonth(subMonths(now, 5));

  const [
    todayVisits,
    monthVisits,
    yearVisits,
    totalMessages,
    pendingMessagesCount,
    resolvedMessagesCount,
    recentVisits,
    recentMessages,
    allStaff,
    allCerts,
    customerCount,
    activeContractsCount,
    financeRecords,
    pendingApprovalDocsCount,
    pendingApprovalFinanceCount,
  ] = await Promise.all([
    prisma.visitorLog.count({ where: { visitedAt: { gte: startOfDay(now) } } }),
    prisma.visitorLog.count({ where: { visitedAt: { gte: startOfMonth(now) } } }),
    prisma.visitorLog.count({ where: { visitedAt: { gte: startOfYear(now) } } }),
    prisma.contactMessage.count({ where: { deletedAt: null } }),
    prisma.contactMessage.count({ where: { deletedAt: null, status: { not: "Đã xử lý" } } }),
    prisma.contactMessage.count({ where: { deletedAt: null, status: "Đã xử lý" } }),
    prisma.visitorLog.findMany({
      where: { visitedAt: { gte: sixMonthsAgo } },
      select: { visitedAt: true },
    }),
    prisma.contactMessage.findMany({
      where: { deletedAt: null, createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true },
    }),
    prisma.staff.findMany({
      select: { department: true, status: true, showOnWebsite: true },
    }),
    prisma.staffCertificate.findMany({
      select: { expiresAt: true },
    }),
    prisma.customer.count(),
    prisma.contract.count({ where: { status: "Đang hiệu lực" } }),
    prisma.financeRecord.findMany({
      select: { code: true, type: true, amountVnd: true, status: true, recordDate: true, dueDate: true },
    }),
    prisma.companyDocument.count({
      where: {
        category: { notIn: ["Biểu mẫu chuẩn", "Cấu hình hệ thống", "THUNG_RAC_ERP"] },
        OR: [{ approvalStatus: "Chờ duyệt" }, { status: "Chờ ký" }],
      },
    }),
    prisma.financeRecord.count({
      where: { approvalStatus: "Chờ duyệt" },
    }),
  ]);

  // Build 7-day series
  const dailySeries = Array.from({ length: 7 }, (_, idx) => {
    const day = subDays(now, 6 - idx);
    const key = format(day, "yyyy-MM-dd");
    const label = format(day, "dd/MM");
    const visits = recentVisits.filter(
      (v) => v.visitedAt >= sevenDaysAgo && format(v.visitedAt, "yyyy-MM-dd") === key
    ).length;
    const messages = recentMessages.filter(
      (m) => m.createdAt >= sevenDaysAgo && format(m.createdAt, "yyyy-MM-dd") === key
    ).length;
    return { label, visits, messages };
  });

  // Build 6-month series
  const monthlySeries = Array.from({ length: 6 }, (_, idx) => {
    const mDate = subMonths(now, 5 - idx);
    const key = format(mDate, "yyyy-MM");
    const label = `T${format(mDate, "M/yy")}`;
    const visits = recentVisits.filter((v) => format(v.visitedAt, "yyyy-MM") === key).length;
    const messages = recentMessages.filter((m) => format(m.createdAt, "yyyy-MM") === key).length;
    return { label, visits, messages };
  });

  // Department breakdown for Pie Chart
  const deptMap = new Map<string, number>();
  for (const s of allStaff) {
    const dept = s.department || "Khác";
    deptMap.set(dept, (deptMap.get(dept) || 0) + 1);
  }
  const departmentData = Array.from(deptMap.entries()).map(([name, value]) => ({ name, value }));

  const activeStaffCount = allStaff.filter((s) => s.status === "Đang làm việc").length;
  const webStaffCount = allStaff.filter((s) => s.status === "Đang làm việc" && s.showOnWebsite).length;

  const sixtyDaysMs = 60 * 24 * 60 * 60 * 1000;
  const expiringCertsCount = allCerts.filter((c) => {
    if (!c.expiresAt) return false;
    return c.expiresAt.getTime() - now.getTime() <= sixtyDaysMs;
  }).length;

  // Build 6-month finance series
  const financeMonthly = Array.from({ length: 6 }, (_, idx) => {
    const mDate = subMonths(now, 5 - idx);
    const key = format(mDate, "yyyy-MM");
    const label = `T${format(mDate, "M/yy")}`;
    let income = 0;
    let expense = 0;
    for (const r of financeRecords) {
      if (r.status !== "Đã thanh toán") continue;
      if (format(r.recordDate, "yyyy-MM") !== key) continue;
      if (r.type === "THU") income += r.amountVnd;
      else if (r.type === "CHI") expense += r.amountVnd;
    }
    return { label, income, expense, profit: income - expense };
  });

  const totalRealIncome = financeRecords
    .filter((r) => r.type === "THU" && r.status === "Đã thanh toán")
    .reduce((sum, r) => sum + r.amountVnd, 0);
  const totalRealExpense = financeRecords
    .filter((r) => r.type === "CHI" && r.status === "Đã thanh toán")
    .reduce((sum, r) => sum + r.amountVnd, 0);
  const totalReceivable = financeRecords
    .filter((r) => r.type === "THU" && r.status !== "Đã thanh toán")
    .reduce((sum, r) => sum + r.amountVnd, 0);
  const in60DaysMs = now.getTime() + 60 * 24 * 60 * 60 * 1000;
  const totalPayable = financeRecords
    .filter((r) => {
      if (r.type !== "CHI" || r.status === "Đã thanh toán") return false;
      // Exclude long-term future renewal fees (> 60 days away) from current payable KPI
      if (r.code?.startsWith("PHI-") && r.dueDate && r.dueDate.getTime() > in60DaysMs) return false;
      return true;
    })
    .reduce((sum, r) => sum + r.amountVnd, 0);
  const formatCompactVnd = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n)) + " đ";

  const summaryRows = [
    {
      metric: "Tài chính (Dòng tiền ròng)",
      current: formatCompactVnd(totalRealIncome - totalRealExpense),
      detail: `Thực thu: ${formatCompactVnd(totalRealIncome)} • Thực chi: ${formatCompactVnd(totalRealExpense)} • Chờ thu: ${formatCompactVnd(totalReceivable)} • Phải trả: ${formatCompactVnd(totalPayable)}`,
      href: "/admin/finance",
    },
    {
      metric: "Lượt truy cập Website",
      current: `${yearVisits} lượt`,
      detail: `Hôm nay: ${todayVisits} • Tháng này: ${monthVisits} (Clarity 24/7)`,
      href: "https://clarity.microsoft.com/projects/view/zo8cm6vg5q/dashboard",
    },
    {
      metric: "Tin nhắn & Yêu cầu báo giá",
      current: `${totalMessages} tin`,
      detail: `Chờ xử lý: ${pendingMessagesCount} • Đã xử lý: ${resolvedMessagesCount}`,
      href: "/admin/messages",
    },
    {
      metric: "Khách hàng & Hợp đồng bảo trì",
      current: `${activeContractsCount} HĐ`,
      detail: `Đang quản lý ${customerCount} khách hàng doanh nghiệp`,
      href: "/admin/crm",
    },
    {
      metric: "Đội ngũ nhân sự",
      current: `${activeStaffCount}/${allStaff.length} người`,
      detail: `Đang hiển thị trên Trang chủ: ${webStaffCount} chuyên gia`,
      href: "/admin/staff",
    },
    {
      metric: "Chứng chỉ & Bằng cấp hãng",
      current: `${allCerts.length} chứng chỉ`,
      detail: expiringCertsCount > 0 ? `${expiringCertsCount} chứng chỉ sắp/đã hết hạn` : "Tất cả đều ổn định",
      href: "/admin/staff",
    },
  ];

  const totalExecutiveTasks = pendingApprovalDocsCount + pendingApprovalFinanceCount;

  return (
    <div className="space-y-4">
      {/* Executive Current Tasks Bar (Direct jump to Approvals & E-Signature) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-2xs ${
          totalExecutiveTasks > 0
            ? "border-amber-300 bg-amber-50/90 text-amber-950"
            : "border-indigo-200 bg-indigo-50/60 text-slate-800"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              totalExecutiveTasks > 0 ? "bg-amber-200/80 text-amber-800" : "bg-indigo-100 text-indigo-700"
            }`}
          >
            <PenTool size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold">
              {totalExecutiveTasks > 0
                ? `Có ${totalExecutiveTasks} đầu việc hiện tại đang chờ Giám đốc đọc, duyệt & ký điện tử`
                : "Hộp việc Trình ký & Phê duyệt của Giám đốc"}
            </div>
            <div className="text-[11px] sm:text-xs opacity-85">
              Hợp đồng / Giấy tờ chờ đọc &amp; ký: <strong>{pendingApprovalDocsCount}</strong> • Phiếu Tài chính chờ duyệt:{" "}
              <strong>{pendingApprovalFinanceCount}</strong>
            </div>
          </div>
        </div>
        <Link
          href="/admin/approvals"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
        >
          Mở Trình ký &amp; Ký điện tử <ArrowRight size={14} />
        </Link>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<Eye className="text-blue-600" size={18} />}
          bg="bg-blue-50"
          title="Truy cập hôm nay"
          value={todayVisits}
          sub={`Tháng: ${monthVisits} • Năm: ${yearVisits}`}
        />
        <StatCard
          icon={<Mail className="text-[#C8102E]" size={18} />}
          bg="bg-rose-50"
          title="Tin nhắn liên hệ"
          value={totalMessages}
          sub={`Chờ xử lý: ${pendingMessagesCount}`}
        />
        <StatCard
          icon={<Users className="text-emerald-600" size={18} />}
          bg="bg-emerald-50"
          title="Nhân sự hoạt động"
          value={activeStaffCount}
          sub={`Hiện Web: ${webStaffCount} chuyên gia`}
        />
        <StatCard
          icon={<Award className="text-amber-600" size={18} />}
          bg="bg-amber-50"
          title="Chứng chỉ năng lực"
          value={allCerts.length}
          sub={expiringCertsCount > 0 ? `Sắp hết hạn: ${expiringCertsCount}` : "100% hợp lệ"}
        />
      </div>

      {/* Financial Snapshot Bar (Thu - Chi - Chờ thu - Nợ & Phí phải trả) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <a href="/admin/finance" className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-3 shadow-2xs transition-colors hover:border-emerald-300">
          <div className="text-[11px] font-semibold text-emerald-700">Thực Thu (Đã TT)</div>
          <div className="mt-0.5 text-base font-extrabold text-emerald-800">{formatCompactVnd(totalRealIncome)}</div>
        </a>
        <a href="/admin/finance" className="rounded-xl border border-rose-200/80 bg-rose-50/40 px-4 py-3 shadow-2xs transition-colors hover:border-rose-300">
          <div className="text-[11px] font-semibold text-rose-700">Thực Chi (Đã TT)</div>
          <div className="mt-0.5 text-base font-extrabold text-rose-800">{formatCompactVnd(totalRealExpense)}</div>
        </a>
        <a href="/admin/finance" className="rounded-xl border border-blue-200/80 bg-blue-50/40 px-4 py-3 shadow-2xs transition-colors hover:border-blue-300">
          <div className="text-[11px] font-semibold text-blue-700">Công nợ Phải Thu</div>
          <div className="mt-0.5 text-base font-extrabold text-blue-800">{formatCompactVnd(totalReceivable)}</div>
        </a>
        <a href="/admin/finance" className="rounded-xl border border-amber-300/80 bg-amber-50/60 px-4 py-3 shadow-2xs transition-colors hover:border-amber-400">
          <div className="text-[11px] font-semibold text-amber-800">Nợ &amp; Phí Phải Trả (Chờ chi)</div>
          <div className="mt-0.5 text-base font-extrabold text-amber-900">{formatCompactVnd(totalPayable)}</div>
        </a>
      </div>

      {/* Interactive Recharts Analytics */}
      <DashboardChartsClient
        dailySeries={dailySeries}
        monthlySeries={monthlySeries}
        financeMonthly={financeMonthly}
        departmentData={departmentData}
        messageStatusData={[
          { name: "Chờ xử lý", value: pendingMessagesCount },
          { name: "Đã xử lý", value: resolvedMessagesCount },
        ]}
        summaryRows={summaryRows}
      />
    </div>
  );
}

function StatCard({
  icon,
  bg,
  title,
  value,
  sub,
}: {
  icon: React.ReactNode;
  bg: string;
  title: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${bg}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-slate-500 truncate">{title}</div>
        <div className="text-xl font-bold leading-tight text-slate-900">{value}</div>
        <div className="mt-0.5 text-[10px] text-slate-400 truncate">{sub}</div>
      </div>
    </div>
  );
}
