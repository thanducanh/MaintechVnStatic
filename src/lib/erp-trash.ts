import { prisma } from "@/lib/prisma";

export const ERP_TRASH_CATEGORY = "THUNG_RAC_ERP";
export const ERP_SYSTEM_CATEGORIES = ["Cấu hình hệ thống", ERP_TRASH_CATEGORY];

export type ErpTrashEntityType = "FINANCE" | "DOCUMENT" | "CRM_CONTRACT";

export async function moveToErpTrash(params: {
  entityType: ErpTrashEntityType;
  title: string;
  summary: string;
  payload: Record<string, any>;
  deletedBy: string;
}) {
  const now = new Date();
  const code = `TRASH-${params.entityType}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  await prisma.companyDocument.create({
    data: {
      code,
      title: params.title || "Mục đã xóa",
      category: ERP_TRASH_CATEGORY,
      status: "Đã xóa",
      partyName: params.entityType,
      feeVnd: 0,
      expiresAt: null,
      signedDate: now,
      notes: JSON.stringify({
        entityType: params.entityType,
        summary: params.summary,
        deletedBy: params.deletedBy,
        deletedAt: now.toISOString(),
        payload: params.payload,
      }),
      createdBy: params.deletedBy,
      updatedBy: params.deletedBy,
      approvalStatus: "Đã duyệt",
      approvedBy: params.deletedBy,
      approvedAt: now,
    },
  });
}

export async function cleanupExpiredErpTrash() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  await prisma.companyDocument
    .deleteMany({
      where: {
        category: ERP_TRASH_CATEGORY,
        createdAt: { lt: thirtyDaysAgo },
      },
    })
    .catch(() => {});
}
