import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";
import { ERP_TRASH_CATEGORY } from "@/lib/erp-trash";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const id = Number(body.id);
    const action = String(body.action || "");
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID mục thùng rác!" }, { status: 400 });
    }

    const trashRecord = await prisma.companyDocument.findFirst({
      where: { id, category: ERP_TRASH_CATEGORY },
    });
    if (!trashRecord) {
      return NextResponse.json({ error: "Không tìm thấy mục này trong Thùng rác!" }, { status: 404 });
    }

    if (action === "purge") {
      await prisma.companyDocument.delete({ where: { id } });
      revalidatePath("/admin/trash");
      return NextResponse.json({ success: true, action: "purge" });
    }

    if (action === "restore") {
      let meta: any = null;
      try {
        meta = JSON.parse(trashRecord.notes || "{}");
      } catch {}
      const entityType = meta?.entityType || trashRecord.partyName;
      const p = meta?.payload || {};
      const actor = String((session as any)?.user?.username || "admin");

      if (entityType === "FINANCE") {
        let code = p.code || null;
        if (code) {
          const clash = await prisma.financeRecord.findUnique({ where: { code } });
          if (clash) code = `${code}-KP${String(Date.now()).slice(-3)}`;
        }
        let validContractId: number | null = null;
        if (p.contractId) {
          const ct = await prisma.contract.findUnique({ where: { id: Number(p.contractId) } });
          if (ct) validContractId = ct.id;
        }
        await prisma.financeRecord.create({
          data: {
            code,
            type: p.type === "CHI" ? "CHI" : "THU",
            category: p.category || "Khác",
            title: p.title || trashRecord.title,
            amountVnd: Number(p.amountVnd) || 0,
            status: p.status || "Chờ chi",
            recordDate: p.recordDate ? new Date(p.recordDate) : new Date(),
            dueDate: p.dueDate ? new Date(p.dueDate) : null,
            contractId: validContractId,
            itemsJson: p.itemsJson || null,
            notes: p.notes || null,
            createdBy: p.createdBy || actor,
            updatedBy: actor,
            approvalStatus: p.approvalStatus || "Đã duyệt",
            approvedBy: p.approvedBy || actor,
            approvedAt: p.approvedAt ? new Date(p.approvedAt) : new Date(),
          },
        });
      } else if (entityType === "DOCUMENT") {
        let code = p.code || null;
        if (code) {
          const clash = await prisma.companyDocument.findUnique({ where: { code } });
          if (clash) code = `${code}-KP${String(Date.now()).slice(-3)}`;
        }
        await prisma.companyDocument.create({
          data: {
            code,
            title: p.title || trashRecord.title,
            category: p.category || "Hợp đồng kinh doanh",
            status: p.status || "Bản nháp",
            partyName: p.partyName || null,
            signedDate: p.signedDate ? new Date(p.signedDate) : null,
            expiresAt: p.expiresAt ? new Date(p.expiresAt) : null,
            feeVnd: Number(p.feeVnd) || 0,
            contentHtml: p.contentHtml || null,
            fileUrls: p.fileUrls || null,
            notes: p.notes || null,
            createdBy: p.createdBy || actor,
            updatedBy: actor,
            approvalStatus: p.approvalStatus || "Đã duyệt",
            approvedBy: p.approvedBy || actor,
            approvedAt: p.approvedAt ? new Date(p.approvedAt) : new Date(),
          },
        });
      } else if (entityType === "CRM_CONTRACT") {
        const cust = p.customerId
          ? await prisma.customer.findUnique({ where: { id: Number(p.customerId) } })
          : null;
        if (!cust) {
          return NextResponse.json(
            { error: "Khách hàng gốc của hợp đồng này đã bị xóa nên không thể khôi phục!" },
            { status: 400 }
          );
        }
        let contractCode = p.contractCode || null;
        if (contractCode) {
          const clash = await prisma.contract.findUnique({ where: { contractCode } });
          if (clash) contractCode = `${contractCode}-KP${String(Date.now()).slice(-3)}`;
        }
        await prisma.contract.create({
          data: {
            customerId: cust.id,
            contractCode,
            title: p.title || trashRecord.title,
            serviceType: p.serviceType || "Bảo trì định kỳ (AMC)",
            valueVnd: Number(p.valueVnd) || 0,
            status: p.status || "Đang hiệu lực",
            startDate: p.startDate ? new Date(p.startDate) : null,
            endDate: p.endDate ? new Date(p.endDate) : null,
            maintenanceCycle: p.maintenanceCycle || null,
            nextMaintenanceDate: p.nextMaintenanceDate ? new Date(p.nextMaintenanceDate) : null,
            assignedStaff: p.assignedStaff || null,
            notes: p.notes || null,
          },
        });
      }

      await prisma.companyDocument.delete({ where: { id } });

      revalidatePath("/admin/trash");
      revalidatePath("/admin/finance");
      revalidatePath("/admin/documents");
      revalidatePath("/admin/crm");
      revalidatePath("/admin");

      return NextResponse.json({ success: true, action: "restore" });
    }

    return NextResponse.json({ error: "Thao tác không hợp lệ!" }, { status: 400 });
  } catch (err: any) {
    console.error("POST /api/admin/trash error:", err);
    return NextResponse.json({ error: err?.message || "Lỗi xử lý Thùng rác!" }, { status: 500 });
  }
}
