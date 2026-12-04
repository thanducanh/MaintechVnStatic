"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Loader2,
  FileText,
  Briefcase,
  Users,
  LayoutDashboard,
  ArrowRight,
  Scale,
} from "lucide-react";
import type { FinanceRecordDTO } from "./FinanceManagerClient";
import type { ContractBudgetDTO } from "./ContractBudgetTab";

export interface DocumentFeeDTO {
  id: number;
  code: string | null;
  title: string;
  category: string;
  partyName: string | null;
  feeVnd: number;
  signedDate: string | null;
  expiresAt: string | null;
  status: string;
}

export interface StaffPayrollSummaryDTO {
  activeCount: number;
  withSalaryCount: number;
  totalMonthlySalaryVnd: number;
  currentPayrollCode: string;
}

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

function formatVnDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const parts = dateStr.slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
}

export default function ReconciliationTab({
  records,
  contracts,
  documentsWithFee,
  staffPayrollSummary,
  onSyncedRecord,
}: {
  records: FinanceRecordDTO[];
  contracts: ContractBudgetDTO[];
  documentsWithFee: DocumentFeeDTO[];
  staffPayrollSummary: StaffPayrollSummaryDTO | null;
  onSyncedRecord: (rec: FinanceRecordDTO) => void;
}) {
  const [syncingDocId, setSyncingDocId] = useState<number | null>(null);

  // 1. Cross-check Documents with Fee <-> Finance Records (PHI-...)
  const docChecks = useMemo(() => {
    const in60DaysMs = Date.now() + 60 * 24 * 60 * 60 * 1000;
    return documentsWithFee.map((doc) => {
      const expectedCode = `PHI-${doc.code || `DOC-${doc.id}`}`;
      const matched = records.find((r) => r.code === expectedCode);
      const expTime = doc.expiresAt ? new Date(doc.expiresAt).getTime() : null;
      const daysLeft = expTime ? Math.ceil((expTime - Date.now()) / (24 * 60 * 60 * 1000)) : null;
      const isFutureScheduled = expTime !== null && expTime > in60DaysMs;

      if (!matched) {
        if (isFutureScheduled) {
          return {
            doc,
            expectedCode,
            matched: null,
            state: "ok" as const,
            issue: `Chưa đến kỳ (còn ${daysLeft} ngày • tự nhắc trước 60 ngày)`,
          };
        }
        return {
          doc,
          expectedCode,
          matched: null,
          state: "missing" as const,
          issue: "Sắp đến hạn nhưng chưa có phiếu bên Tài chính!",
        };
      }
      const amountDiff = Math.round(matched.amountVnd) !== Math.round(doc.feeVnd);
      if (amountDiff) {
        return {
          doc,
          expectedCode,
          matched,
          state: "mismatch" as const,
          issue: `Lệch tiền: Hồ sơ ${formatVnd(doc.feeVnd)} ≠ Tài chính ${formatVnd(matched.amountVnd)}`,
        };
      }
      if (isFutureScheduled && matched.status !== "Đã thanh toán") {
        return {
          doc,
          expectedCode,
          matched,
          state: "ok" as const,
          issue: `Đã lưu lịch (còn ${daysLeft} ngày • ẩn khỏi nợ ngắn hạn)`,
        };
      }
      return {
        doc,
        expectedCode,
        matched,
        state: "ok" as const,
        issue: `Đã khớp (${matched.status})`,
      };
    });
  }, [documentsWithFee, records]);

  // 2. Cross-check CRM Contracts <-> Finance Income Records (THU)
  const contractChecks = useMemo(() => {
    return contracts.map((c) => {
      const linkedIncome = records
        .filter((r) => r.contractId === c.id && r.type === "THU")
        .reduce((sum, r) => sum + (r.amountVnd || 0), 0);
      const linkedPaid = records
        .filter((r) => r.contractId === c.id && r.type === "THU" && r.status === "Đã thanh toán")
        .reduce((sum, r) => sum + (r.amountVnd || 0), 0);
      const missingAmount = Math.max(0, (c.valueVnd || 0) - linkedIncome);
      const hasBudget = Boolean(c.budgetItemsJson && c.budgetItemsJson !== "[]");

      let state: "ok" | "missing" | "partial" = "ok";
      let issue = "Đã lên sổ đủ 100%";
      if ((c.valueVnd || 0) > 0 && linkedIncome === 0) {
        state = "missing";
        issue = "Chưa có phiếu Thu nào bên Tài chính!";
      } else if (missingAmount > 1000) {
        state = "partial";
        issue = `Còn ${formatVnd(missingAmount)} chưa ghi nhận lên sổ Thu`;
      }
      return { contract: c, linkedIncome, linkedPaid, missingAmount, hasBudget, state, issue };
    });
  }, [contracts, records]);

  // 3. Cross-check Staff Salaries <-> Current Month Payroll Payable
  const payrollCheck = useMemo(() => {
    if (!staffPayrollSummary) return null;
    const matchedPayroll = records.find((r) => r.code === staffPayrollSummary.currentPayrollCode) || null;
    const staffTotal = staffPayrollSummary.totalMonthlySalaryVnd;

    if (staffTotal === 0) {
      return {
        state: "info" as const,
        matchedPayroll,
        issue: `Chưa thiết lập mức lương cho nhân sự nào (${staffPayrollSummary.activeCount} nhân sự đang làm việc)`,
      };
    }
    if (!matchedPayroll) {
      return {
        state: "missing" as const,
        matchedPayroll: null,
        issue: `Chưa có phiếu nợ lương ${staffPayrollSummary.currentPayrollCode} bên Tài chính`,
      };
    }
    if (Math.round(matchedPayroll.amountVnd) !== Math.round(staffTotal)) {
      return {
        state: "mismatch" as const,
        matchedPayroll,
        issue: `Lệch quỹ lương: Nhân sự ${formatVnd(staffTotal)} ≠ Phiếu lương ${formatVnd(matchedPayroll.amountVnd)}`,
      };
    }
    return {
      state: "ok" as const,
      matchedPayroll,
      issue: `Khớp 100% (${staffPayrollSummary.withSalaryCount} nhân sự • ${matchedPayroll.status})`,
    };
  }, [staffPayrollSummary, records]);

  // 4. Dashboard Consistency Totals
  const dashboardTotals = useMemo(() => {
    const paidIn = records.filter((r) => r.type === "THU" && r.status === "Đã thanh toán").reduce((s, r) => s + r.amountVnd, 0);
    const paidOut = records.filter((r) => r.type === "CHI" && r.status === "Đã thanh toán").reduce((s, r) => s + r.amountVnd, 0);
    const pendingIn = records.filter((r) => r.type === "THU" && r.status !== "Đã thanh toán").reduce((s, r) => s + r.amountVnd, 0);
    const pendingOut = records.filter((r) => r.type === "CHI" && r.status !== "Đã thanh toán").reduce((s, r) => s + r.amountVnd, 0);
    return { paidIn, paidOut, net: paidIn - paidOut, pendingIn, pendingOut };
  }, [records]);

  const totalIssues =
    docChecks.filter((d) => d.state !== "ok").length +
    contractChecks.filter((c) => c.state !== "ok").length +
    (payrollCheck && (payrollCheck.state === "missing" || payrollCheck.state === "mismatch") ? 1 : 0);

  const handleSyncDocFee = async (docId: number) => {
    setSyncingDocId(docId);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "syncDocFee", docId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể đồng bộ!");
        return;
      }
      onSyncedRecord(data.record);
      toast.success("Đã đồng bộ khoản phí sang Tài chính thành công!");
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSyncingDocId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Executive Reconciliation Health Banner */}
      <div
        className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
          totalIssues === 0
            ? "border-emerald-200 bg-emerald-50/70"
            : "border-amber-300 bg-amber-50/70"
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              totalIssues === 0 ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"
            }`}
          >
            <Scale size={20} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {totalIssues === 0
                ? "Hệ thống Đối chiếu 3 Chiều: KHỚP 100%"
                : `Phát hiện ${totalIssues} điểm lệch / thiếu giữa Giấy tờ, Hợp đồng và Tài chính`}
            </h3>
            <p className="text-xs text-slate-600">
              Dành riêng cho Giám đốc &amp; Quản lý cấp cao kiểm tra chéo dữ liệu giữa Hồ sơ, CRM, Nhân sự, Tài chính và Dashboard Tổng quan.
            </p>
          </div>
        </div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          <LayoutDashboard size={13} /> Mở Dashboard Tổng quan
        </Link>
      </div>

      {/* Section 1: Documents with Fee <-> Finance */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-indigo-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">
              1. Đối chiếu Giấy tờ có Phí / Tên miền ({docChecks.length}) ↔ Tài chính (Chờ chi)
            </h4>
          </div>
          <Link href="/admin/documents" className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1">
            Mở Giấy tờ <ArrowRight size={12} />
          </Link>
        </div>
        {docChecks.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-500">
            Chưa có hồ sơ nào có Phí duy trì &gt; 0 trong mục Giấy tờ &amp; HĐ.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {docChecks.map(({ doc, expectedCode, matched, state, issue }) => (
              <div key={doc.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] font-bold rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                      {doc.code || `DOC-${doc.id}`} → {expectedCode}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{doc.title}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                    <span>Phí hồ sơ: <strong className="text-slate-800">{formatVnd(doc.feeVnd)}</strong></span>
                    <span>Hạn gia hạn: <strong>{formatVnDate(doc.expiresAt)}</strong></span>
                    {matched && <span>Bên Tài chính: <strong className="text-slate-800">{formatVnd(matched.amountVnd)}</strong> ({matched.status})</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {state === "ok" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 size={13} /> {issue}
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                        <AlertTriangle size={13} /> {issue}
                      </span>
                      <button
                        type="button"
                        disabled={syncingDocId === doc.id}
                        onClick={() => handleSyncDocFee(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#C8102E] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#a60d25] disabled:opacity-60"
                      >
                        {syncingDocId === doc.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                        Đồng bộ ngay
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: CRM Contracts <-> Finance Income */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-3">
          <div className="flex items-center gap-2">
            <Briefcase size={16} className="text-blue-600" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">
              2. Đối chiếu Hợp đồng CRM ({contractChecks.length}) ↔ Sổ Thu Tài chính
            </h4>
          </div>
          <Link href="/admin/crm" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
            Mở CRM <ArrowRight size={12} />
          </Link>
        </div>
        {contractChecks.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-500">
            Chưa có hợp đồng kinh doanh nào trong CRM.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {contractChecks.map(({ contract, linkedIncome, linkedPaid, hasBudget, state, issue }) => (
              <div key={contract.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {contract.contractCode && (
                      <span className="font-mono text-[10px] font-bold rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                        {contract.contractCode}
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-900">{contract.title}</span>
                    <span className="text-[11px] text-slate-500">• {contract.customer.companyName}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                    <span>Giá trị HĐ: <strong className="text-slate-900">{formatVnd(contract.valueVnd)}</strong></span>
                    <span>Đã lên sổ Thu: <strong className="text-blue-700">{formatVnd(linkedIncome)}</strong></span>
                    <span>Đã thực thu: <strong className="text-emerald-700">{formatVnd(linkedPaid)}</strong></span>
                    <span>Dự toán chi phí: <strong className={hasBudget ? "text-emerald-700" : "text-amber-600"}>{hasBudget ? "Đã lập" : "Chưa lập"}</strong></span>
                  </div>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                    state === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : state === "missing"
                      ? "bg-rose-50 border-rose-200 text-rose-700"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  {state === "ok" ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                  {issue}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3 & 4: Staff Payroll Check + Dashboard Sync Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-purple-600" />
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                3. Đối chiếu Bảng lương Nhân sự ↔ Nợ lương
              </h4>
            </div>
            <Link href="/admin/staff" className="text-[11px] font-semibold text-purple-600 hover:underline">
              Nhân sự →
            </Link>
          </div>
          {payrollCheck && staffPayrollSummary && (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng quỹ lương từ Nhân sự ({staffPayrollSummary.withSalaryCount}/{staffPayrollSummary.activeCount} người):</span>
                <strong className="text-slate-900">{formatVnd(staffPayrollSummary.totalMonthlySalaryVnd)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phiếu lương tháng này ({staffPayrollSummary.currentPayrollCode}):</span>
                <strong className="text-slate-900">
                  {payrollCheck.matchedPayroll ? formatVnd(payrollCheck.matchedPayroll.amountVnd) : "Chưa có"}
                </strong>
              </div>
              <div
                className={`mt-2 rounded-lg p-2.5 text-[11px] font-semibold flex items-center gap-1.5 ${
                  payrollCheck.state === "ok"
                    ? "bg-emerald-50 text-emerald-700"
                    : payrollCheck.state === "info"
                    ? "bg-slate-50 text-slate-600"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {payrollCheck.state === "ok" ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                {payrollCheck.issue}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LayoutDashboard size={16} className="text-emerald-600" />
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                4. Số liệu đồng bộ lên Dashboard Tổng quan
              </h4>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
              Realtime DB
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-emerald-50/70 p-2.5">
              <div className="text-[10px] text-emerald-700 font-semibold">Thực Thu (Đã TT)</div>
              <div className="font-extrabold text-emerald-800">{formatVnd(dashboardTotals.paidIn)}</div>
            </div>
            <div className="rounded-lg bg-rose-50/70 p-2.5">
              <div className="text-[10px] text-rose-700 font-semibold">Thực Chi (Đã TT)</div>
              <div className="font-extrabold text-rose-800">{formatVnd(dashboardTotals.paidOut)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <div className="text-[10px] text-slate-500 font-semibold">Chờ Thu (Công nợ)</div>
              <div className="font-bold text-slate-800">{formatVnd(dashboardTotals.pendingIn)}</div>
            </div>
            <div className="rounded-lg bg-amber-50/70 p-2.5">
              <div className="text-[10px] text-amber-700 font-semibold">Chờ Chi (Nợ + Phí)</div>
              <div className="font-bold text-amber-800">{formatVnd(dashboardTotals.pendingOut)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
