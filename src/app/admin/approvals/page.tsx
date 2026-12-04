import { getSession } from "@/actions/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import ApprovalsClient, {
  ApprovalDocumentDTO,
  ApprovalFinanceDTO,
  SavedSignatureDTO,
} from "./ApprovalsClient";

export const metadata = {
  title: "Trình ký & Phê duyệt | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const u = session.user;
  const isExecutive =
    u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";
  if (!isExecutive) {
    redirect("/admin/messages");
  }

  const [docs, finances, sigDoc] = await Promise.all([
    prisma.companyDocument.findMany({
      where: {
        category: { notIn: ["Biểu mẫu chuẩn", "Cấu hình hệ thống", "THUNG_RAC_ERP"] },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    prisma.financeRecord.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.companyDocument.findUnique({
      where: { code: "SYSTEM-DIRECTOR-SIGNATURE" },
      select: { contentHtml: true, notes: true },
    }),
  ]);

  const serializedDocs: ApprovalDocumentDTO[] = docs.map((d) => ({
    id: d.id,
    code: d.code,
    title: d.title,
    category: d.category,
    status: d.status,
    partyName: d.partyName,
    signedDate: d.signedDate ? d.signedDate.toISOString() : null,
    expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
    feeVnd: d.feeVnd || 0,
    contentHtml: d.contentHtml,
    notes: d.notes,
    createdBy: d.createdBy,
    approvalStatus: d.approvalStatus,
    approvedBy: d.approvedBy,
    approvedAt: d.approvedAt ? d.approvedAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const serializedFinances: ApprovalFinanceDTO[] = finances.map((f) => ({
    id: f.id,
    code: f.code,
    type: f.type,
    category: f.category,
    title: f.title,
    amountVnd: f.amountVnd,
    status: f.status,
    recordDate: f.recordDate.toISOString(),
    dueDate: f.dueDate ? f.dueDate.toISOString() : null,
    notes: f.notes,
    createdBy: f.createdBy,
    approvalStatus: f.approvalStatus,
    approvedBy: f.approvedBy,
    approvedAt: f.approvedAt ? f.approvedAt.toISOString() : null,
    createdAt: f.createdAt.toISOString(),
  }));

  let savedSignature: SavedSignatureDTO | null = null;
  if (sigDoc?.contentHtml && sigDoc.contentHtml.startsWith("data:image/")) {
    let meta: any = {};
    try {
      meta = JSON.parse(sigDoc.notes || "{}");
    } catch {}
    savedSignature = {
      signatureDataUrl: sigDoc.contentHtml,
      signerName: meta.signerName || u?.fullName || "Nguyễn Đình Thanh",
      signerTitle: meta.signerTitle || "Tổng Giám đốc",
    };
  }

  return (
    <ApprovalsClient
      initialDocs={serializedDocs}
      initialFinances={serializedFinances}
      initialSavedSignature={savedSignature}
      defaultSignerName={u?.fullName || "Nguyễn Đình Thanh"}
    />
  );
}
