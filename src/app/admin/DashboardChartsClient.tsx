"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ArrowRight, TrendingUp, BarChart3, PieChart as PieIcon } from "lucide-react";

export interface TimeSeriesPoint {
  label: string;
  visits: number;
  messages: number;
}

export interface PieSlice {
  name: string;
  value: number;
}

export interface FinancePoint {
  label: string;
  income: number;
  expense: number;
  profit: number;
}

interface DashboardChartsProps {
  dailySeries: TimeSeriesPoint[];
  monthlySeries: TimeSeriesPoint[];
  financeMonthly: FinancePoint[];
  departmentData: PieSlice[];
  messageStatusData: PieSlice[];
  summaryRows: {
    metric: string;
    current: string;
    detail: string;
    href: string;
  }[];
}

const PIE_COLORS = ["#0f172a", "#C8102E", "#0284c7", "#10b981", "#f59e0b", "#6366f1", "#64748b"];
const STATUS_COLORS = ["#f59e0b", "#10b981"];

function shortVnd(val: number) {
  if (Math.abs(val) >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)} tỷ`;
  if (Math.abs(val) >= 1_000_000) return `${(val / 1_000_000).toFixed(1)} tr`;
  if (Math.abs(val) >= 1_000) return `${Math.round(val / 1_000)}k`;
  return String(val);
}

export default function DashboardChartsClient({
  dailySeries,
  monthlySeries,
  financeMonthly,
  departmentData,
  messageStatusData,
  summaryRows,
}: DashboardChartsProps) {
  const [chartMode, setChartMode] = useState<"finance" | "web">("finance");
  const [range, setRange] = useState<"7d" | "6m">("7d");
  const activeSeries = range === "7d" ? dailySeries : monthlySeries;
  const totalDeptStaff = departmentData.reduce((acc, d) => acc + d.value, 0);
  const totalMsgs = messageStatusData.reduce((acc, d) => acc + d.value, 0);

  return (
    <div className="space-y-4">
      {/* Mode Switch: Executive Finance vs Web Traffic */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg bg-slate-200/70 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setChartMode("finance")}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              chartMode === "finance" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Biểu đồ Tài chính (Thu – Chi – Lợi nhuận)
          </button>
          <button
            type="button"
            onClick={() => setChartMode("web")}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              chartMode === "web" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Biểu đồ Vận hành Web (Truy cập &amp; Tin nhắn)
          </button>
        </div>

        <Link href="/admin/finance" className="text-xs font-semibold text-[#C8102E] hover:underline">
          + Ghi phiếu Thu / Chi →
        </Link>
      </div>

      {/* Row 1: Bar Chart + Line/Area Trend Chart */}
      {chartMode === "finance" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-7">
            <div className="mb-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BarChart3 size={16} className="text-emerald-600" />
                Doanh thu Thực thu &amp; Chi phí (6 tháng gần nhất)
              </h2>
              <p className="text-[11px] text-slate-500">
                So sánh tiền thực thu và chi phí dự án theo từng tháng (VND)
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeMonthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={shortVnd} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => new Intl.NumberFormat("vi-VN").format(Number(val) || 0) + " đ"}
                    contentStyle={{ borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                  />
                  <Bar dataKey="income" name="Thực thu" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" name="Thực chi" fill="#C8102E" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-5">
            <div className="mb-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <TrendingUp size={16} className="text-blue-600" />
                Xu hướng Dòng tiền ròng (Thu − Chi)
              </h2>
              <p className="text-[11px] text-slate-500">
                Lợi nhuận dòng tiền thực tế qua 6 tháng gần nhất
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financeMonthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f172a" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={shortVnd} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => new Intl.NumberFormat("vi-VN").format(Number(val) || 0) + " đ"}
                    contentStyle={{ borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name="Dòng tiền ròng"
                    stroke="#0f172a"
                    strokeWidth={2.5}
                    fill="url(#profitGrad)"
                    dot={{ r: 3.5, fill: "#0f172a", strokeWidth: 2, stroke: "#fff" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Bar Chart: Visits vs Messages */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BarChart3 size={16} className="text-[#C8102E]" />
                Lưu lượng truy cập &amp; Yêu cầu liên hệ
              </h2>
              <p className="text-[11px] text-slate-500">
                Biểu đồ cột so sánh lượng khách vào web và số tin nhắn gửi về
              </p>
            </div>
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setRange("7d")}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  range === "7d" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                7 ngày
              </button>
              <button
                type="button"
                onClick={() => setRange("6m")}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  range === "6m" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                6 tháng
              </button>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                />
                <Bar dataKey="visits" name="Lượt truy cập" fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="messages" name="Tin nhắn" fill="#C8102E" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line/Area Chart: Growth Trend */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <TrendingUp size={16} className="text-sky-600" />
              Xu hướng tăng trưởng truy cập
            </h2>
            <p className="text-[11px] text-slate-500">
              Biểu đồ đường theo dõi biến động lượng người xem theo {range === "7d" ? "ngày" : "tháng"}
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name="Lượt truy cập"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  fill="url(#visitGrad)"
                  dot={{ r: 3.5, fill: "#0284c7", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {/* Row 2: Pie Chart (Staff Breakdown) + Executive Summary Table */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Donut Chart: Staff by Department */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <PieIcon size={16} className="text-indigo-600" />
                Cơ cấu nhân sự theo phòng ban
              </h2>
              <p className="text-[11px] text-slate-500">Biểu đồ tỷ trọng nguồn lực công ty</p>
            </div>
            <Link href="/admin/staff" className="text-xs font-semibold text-[#C8102E] hover:underline">
              Chi tiết →
            </Link>
          </div>

          {totalDeptStaff === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs text-slate-400">
              Chưa có dữ liệu nhân sự
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={departmentData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {departmentData.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {departmentData.map((item, idx) => {
                  const pct = Math.round((item.value / totalDeptStaff) * 100);
                  return (
                    <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="truncate text-slate-700 font-medium">{item.name}</span>
                      </div>
                      <span className="shrink-0 font-semibold text-slate-900">
                        {item.value} <span className="font-normal text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Executive Summary Table (like financial report table) */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Bảng tổng hợp chỉ số vận hành</h2>
                <p className="text-[11px] text-slate-500">
                  Tổng quan nhanh các hạng mục cốt lõi của Maintech Vietnam
                </p>
              </div>
              <Link
                href="/admin/messages"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Mở Tin nhắn <ArrowRight size={13} />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Chỉ tiêu</th>
                    <th className="px-3 py-2 font-semibold text-right">Hiện tại</th>
                    <th className="px-3 py-2 font-semibold">Ghi chú</th>
                    <th className="px-3 py-2 font-semibold text-right">Truy cập</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryRows.map((row) => (
                    <tr key={row.metric} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-semibold text-slate-800">{row.metric}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900 whitespace-nowrap">
                        {row.current}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">{row.detail}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        {row.href.startsWith("http") ? (
                          <a
                            href={row.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#C8102E] hover:underline"
                          >
                            Xem ↗
                          </a>
                        ) : (
                          <Link href={row.href} className="font-semibold text-[#C8102E] hover:underline">
                            Xem →
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mini message processing progress bar */}
          <div className="mt-4 rounded-lg bg-slate-50 px-3.5 py-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">Tỷ lệ xử lý tin nhắn khách hàng</span>
              <span className="font-bold text-slate-900">
                {totalMsgs === 0
                  ? "Chưa có tin nhắn"
                  : `${Math.round(((messageStatusData[1]?.value || 0) / totalMsgs) * 100)}% đã xử lý`}
              </span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
              {totalMsgs > 0 && (
                <>
                  <div
                    style={{
                      width: `${((messageStatusData[1]?.value || 0) / totalMsgs) * 100}%`,
                      backgroundColor: STATUS_COLORS[1],
                    }}
                  />
                  <div
                    style={{
                      width: `${((messageStatusData[0]?.value || 0) / totalMsgs) * 100}%`,
                      backgroundColor: STATUS_COLORS[0],
                    }}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
