import { getSession } from "@/actions/auth";
import { prisma } from "@/lib/prisma";
import { INITIAL_DOCUMENT_TEMPLATES } from "@/lib/document-templates";
import { redirect } from "next/navigation";
import DocumentsManagerClient from "./DocumentsManagerClient";

export const metadata = {
  title: "Kho Giấy tờ & Hợp đồng Mẫu | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  // Auto-seed any missing standard templates by code (safe for upgrades without overwriting customized templates)
  const existingTemplates = await prisma.companyDocument.findMany({
    where: { category: "Biểu mẫu chuẩn" },
    select: { code: true },
  });
  const existingCodes = new Set(existingTemplates.map((t) => t.code).filter(Boolean));
  for (const tpl of INITIAL_DOCUMENT_TEMPLATES) {
    if (!existingCodes.has(tpl.code)) {
      await prisma.companyDocument
        .create({
          data: {
            code: tpl.code,
            title: tpl.title,
            category: "Biểu mẫu chuẩn",
            status: "Đang áp dụng",
            partyName: tpl.partyName,
            signedDate: new Date(),
            contentHtml: tpl.contentHtml,
            notes: tpl.notes,
          },
        })
        .catch(() => {});
    }
  }

  const [documents, profileDoc, customers, staffList, relatedFinances] = await Promise.all([
    prisma.companyDocument.findMany({
      where: { category: { notIn: ["Cấu hình hệ thống", "THUNG_RAC_ERP"] } },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.companyDocument.findUnique({
      where: { code: "SYSTEM-MAINTECH-PROFILE" },
      select: { notes: true },
    }),
    prisma.customer.findMany({
      select: {
        id: true,
        companyName: true,
        taxCode: true,
        address: true,
        contactPerson: true,
        phone: true,
      },
      orderBy: { companyName: "asc" },
    }),
    prisma.staff.findMany({
      select: {
        id: true,
        fullName: true,
        roleVi: true,
        department: true,
        phone: true,
        email: true,
      },
      orderBy: { fullName: "asc" },
    }),
    prisma.financeRecord.findMany({
      where: {
        OR: [
          { code: { startsWith: "PHI-" } },
          { code: { startsWith: "GH-" } },
        ],
      },
      select: {
        id: true,
        code: true,
        title: true,
        amountVnd: true,
        status: true,
        recordDate: true,
        dueDate: true,
        notes: true,
      },
      orderBy: { recordDate: "desc" },
    }),
  ]);

  const u = session.user;
  const canManageTemplates =
    u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";

  const serializedDocs = documents.map((d) => ({
    ...d,
    signedDate: d.signedDate ? d.signedDate.toISOString() : null,
    expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
    approvedAt: d.approvedAt ? d.approvedAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const serializedRelatedFinances = relatedFinances.map((f) => ({
    ...f,
    recordDate: f.recordDate.toISOString(),
    dueDate: f.dueDate ? f.dueDate.toISOString() : null,
  }));

  let initialCompanyProfile: any = null;
  if (profileDoc?.notes) {
    try {
      initialCompanyProfile = JSON.parse(profileDoc.notes);
    } catch {}
  }

  return (
    <DocumentsManagerClient
      initialDocs={serializedDocs}
      customers={customers}
      staffList={staffList}
      canManageTemplates={canManageTemplates}
      initialRelatedFinances={serializedRelatedFinances}
      initialCompanyProfile={initialCompanyProfile}
    />
  );
}
