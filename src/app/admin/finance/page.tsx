import { getSession } from "@/actions/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import FinanceManagerClient from "./FinanceManagerClient";

export const metadata = {
  title: "Tài chính Dự án & Công nợ | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const user = (session as any)?.user || {};
  const isSuperAdmin = user.username === "admin" || user.role === "SUPER_ADMIN";
  const userPerms = String(user.permissions || "")
    .split(",")
    .map((p: string) => p.trim())
    .filter(Boolean);
  const canViewBudget = isSuperAdmin || userPerms.includes("all") || userPerms.includes("budget");

  // Auto-create monthly payroll payable at the start of each month if any staff has salary > 0
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const payrollCode = `LUONG-${year}-${String(month).padStart(2, "0")}`;

  const [existingPayroll, activeStaff] = await Promise.all([
    prisma.financeRecord.findUnique({ where: { code: payrollCode } }),
    prisma.staff.findMany({
      where: { status: "Đang làm việc" },
      select: { id: true, fullName: true, roleVi: true, department: true, monthlySalaryVnd: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  const totalStaffSalary = activeStaff.reduce((sum, s) => sum + (s.monthlySalaryVnd || 0), 0);
  if (!existingPayroll && totalStaffSalary > 0) {
    const items = activeStaff.map((s) => ({
      id: `staff-${s.id}`,
      label: s.fullName,
      sublabel: `${s.roleVi} • ${s.department}`,
      amountVnd: s.monthlySalaryVnd || 0,
      paid: false,
      paidAt: null,
    }));
    await prisma.financeRecord
      .create({
        data: {
          code: payrollCode,
          type: "CHI",
          category: "Nợ lương nhân viên",
          title: `Bảng lương nhân sự tháng ${String(month).padStart(2, "0")}/${year}`,
          amountVnd: totalStaffSalary,
          status: "Chờ chi",
          recordDate: new Date(year, month - 1, 1),
          dueDate: new Date(year, month, 5),
          itemsJson: JSON.stringify(items),
          notes: "Tự động tạo đầu tháng từ bảng lương nhân sự. Bấm vào để trả lương từng người.",
        },
      })
      .catch(() => {});
  }

  // Auto-create renewal payables for documents expiring within 60 days (2 months)
  const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const dueSoonDocs = await prisma.companyDocument.findMany({
    where: {
      category: { not: "Biểu mẫu chuẩn" },
      status: { not: "Hết hiệu lực" },
      feeVnd: { gt: 0 },
      expiresAt: { lte: in60Days },
    },
  });
  for (const d of dueSoonDocs) {
    const finCode = `PHI-${d.code || `DOC-${d.id}`}`;
    const exists = await prisma.financeRecord.findUnique({ where: { code: finCode } });
    if (!exists) {
      await prisma.financeRecord
        .create({
          data: {
            code: finCode,
            type: "CHI",
            category: "Phí duy trì & Pháp lý",
            title: `Phí duy trì / Gia hạn: ${d.title}`,
            amountVnd: d.feeVnd,
            status: "Chờ chi",
            recordDate: now,
            dueDate: d.expiresAt,
            notes: `Tự động kích hoạt trước hạn 60 ngày từ Giấy tờ & HĐ (${d.code || `ID ${d.id}`}).`,
          },
        })
        .catch(() => {});
    }
  }

  const [records, contracts, docsWithFee] = await Promise.all([
    prisma.financeRecord.findMany({
      include: {
        contract: {
          select: {
            id: true,
            contractCode: true,
            title: true,
            customer: { select: { companyName: true } },
          },
        },
      },
      orderBy: [{ recordDate: "desc" }, { id: "desc" }],
    }),
    prisma.contract.findMany({
      select: {
        id: true,
        contractCode: true,
        title: true,
        serviceType: true,
        valueVnd: true,
        status: true,
        budgetItemsJson: true,
        profitSplitJson: true,
        customer: { select: { companyName: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    canViewBudget
      ? prisma.companyDocument.findMany({
          where: {
            category: { not: "Biểu mẫu chuẩn" },
            feeVnd: { gt: 0 },
          },
          select: {
            id: true,
            code: true,
            title: true,
            category: true,
            partyName: true,
            feeVnd: true,
            signedDate: true,
            expiresAt: true,
            status: true,
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  const serializedRecords = records.map((r) => ({
    ...r,
    recordDate: r.recordDate.toISOString(),
    dueDate: r.dueDate ? r.dueDate.toISOString() : null,
    approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  const safeContracts = contracts.map((c) =>
    canViewBudget
      ? c
      : {
          ...c,
          valueVnd: 0,
          budgetItemsJson: null,
          profitSplitJson: null,
        }
  );

  const serializedDocsWithFee = docsWithFee.map((d) => ({
    ...d,
    signedDate: d.signedDate ? d.signedDate.toISOString() : null,
    expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
  }));

  const staffPayrollSummary = canViewBudget
    ? {
        activeCount: activeStaff.length,
        withSalaryCount: activeStaff.filter((s) => (s.monthlySalaryVnd || 0) > 0).length,
        totalMonthlySalaryVnd: totalStaffSalary,
        currentPayrollCode: payrollCode,
      }
    : null;

  const canApprove = isSuperAdmin || user.role === "MANAGER";

  return (
    <FinanceManagerClient
      initialRecords={serializedRecords}
      contractOptions={safeContracts}
      canViewBudget={canViewBudget}
      canApprove={canApprove}
      documentsWithFee={serializedDocsWithFee}
      staffPayrollSummary={staffPayrollSummary}
    />
  );
}
