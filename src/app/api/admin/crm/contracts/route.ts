import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";
import { moveToErpTrash } from "@/lib/erp-trash";

function parseOptionalDate(val: any): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const customerId = Number(body.customerId);

    if (!customerId || Number.isNaN(customerId)) {
      return NextResponse.json({ error: "Vui lòng chọn Khách hàng cho hợp đồng!" }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "Vui lòng nhập Tên hợp đồng / gói dịch vụ!" }, { status: 400 });
    }

    const data = {
      contractCode: body.contractCode ? String(body.contractCode).trim() : null,
      customerId,
      title,
      serviceType: String(body.serviceType || "Bảo trì định kỳ (AMC)").trim(),
      valueVnd: Number(body.valueVnd) || 0,
      startDate: parseOptionalDate(body.startDate),
      endDate: parseOptionalDate(body.endDate),
      maintenanceCycle: body.maintenanceCycle ? String(body.maintenanceCycle).trim() : "Hàng quý",
      nextMaintenanceDate: parseOptionalDate(body.nextMaintenanceDate),
      assignedStaff: body.assignedStaff ? String(body.assignedStaff).trim() : null,
      status: String(body.status || "Đang hiệu lực").trim(),
      notes: body.notes ? String(body.notes).trim() : null,
    };

    const record = body.id
      ? await prisma.contract.update({
          where: { id: Number(body.id) },
          data,
          include: { customer: { select: { id: true, companyName: true, code: true } } },
        })
      : await prisma.contract.create({
          data,
          include: { customer: { select: { id: true, companyName: true, code: true } } },
        });

    revalidatePath("/admin/crm");
    revalidatePath("/admin/finance");
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      contract: {
        ...record,
        startDate: record.startDate ? record.startDate.toISOString() : null,
        endDate: record.endDate ? record.endDate.toISOString() : null,
        nextMaintenanceDate: record.nextMaintenanceDate ? record.nextMaintenanceDate.toISOString() : null,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("POST /api/admin/crm/contracts error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Mã hợp đồng này đã tồn tại!" }, { status: 400 });
    }
    return NextResponse.json({ error: err?.message || "Không thể lưu hợp đồng" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const user = (session as any)?.user || {};
    const isSuperAdmin = user.username === "admin" || user.role === "SUPER_ADMIN";
    const perms = String(user.permissions || "")
      .split(",")
      .map((p: string) => p.trim())
      .filter(Boolean);
    const canManageBudget = isSuperAdmin || perms.includes("all") || perms.includes("budget");

    if (!canManageBudget) {
      return NextResponse.json(
        { error: "Chỉ Giám đốc (Super Admin) hoặc Quản lý được cấp quyền Dự toán mới có quyền truy cập mục này!" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const id = Number(body.id);
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID hợp đồng!" }, { status: 400 });
    }

    const updateData: any = {};
    if (body.valueVnd !== undefined) {
      updateData.valueVnd = Number(body.valueVnd) || 0;
    }
    if (Array.isArray(body.budgetItems)) {
      const normalized = body.budgetItems
        .filter((it: any) => String(it?.name || "").trim())
        .map((it: any, idx: number) => ({
          id: String(it.id || `cost-${Date.now()}-${idx}`),
          category: String(it.category || "Chi phí phát sinh").trim(),
          name: String(it.name || "").trim(),
          estimatedVnd: Number(it.estimatedVnd) || 0,
          actualVnd: Number(it.actualVnd) || 0,
          note: String(it.note || "").trim(),
        }));
      updateData.budgetItemsJson = JSON.stringify(normalized);
    }
    if (body.profitSplit && typeof body.profitSplit === "object") {
      updateData.profitSplitJson = JSON.stringify({
        salaryOpsPct: Math.max(0, Math.min(100, Number(body.profitSplit.salaryOpsPct) || 0)),
        bonusPct: Math.max(0, Math.min(100, Number(body.profitSplit.bonusPct) || 0)),
        reservePct: Math.max(0, Math.min(100, Number(body.profitSplit.reservePct) || 0)),
        companyProfitPct: Math.max(0, Math.min(100, Number(body.profitSplit.companyProfitPct) || 0)),
      });
    }

    const updated = await prisma.contract.update({
      where: { id },
      data: updateData,
      include: { customer: { select: { id: true, companyName: true, code: true } } },
    });

    revalidatePath("/admin/finance");
    revalidatePath("/admin/crm");
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      contract: {
        ...updated,
        startDate: updated.startDate ? updated.startDate.toISOString() : null,
        endDate: updated.endDate ? updated.endDate.toISOString() : null,
        nextMaintenanceDate: updated.nextMaintenanceDate ? updated.nextMaintenanceDate.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("PATCH /api/admin/crm/contracts error:", err);
    return NextResponse.json({ error: err?.message || "Không thể lưu dự toán hợp đồng" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID hợp đồng!" }, { status: 400 });
    }

    const existing = await prisma.contract.findUnique({
      where: { id },
      include: { customer: { select: { companyName: true } } },
    });
    if (existing) {
      const actor = String((session as any)?.user?.username || "admin");
      const vnd = new Intl.NumberFormat("vi-VN").format(Math.round(existing.valueVnd)) + " đ";
      await moveToErpTrash({
        entityType: "CRM_CONTRACT",
        title: existing.title,
        summary: `${existing.contractCode || "—"} • ${existing.customer?.companyName || ""} • +${vnd}`,
        payload: {
          ...existing,
          startDate: existing.startDate ? existing.startDate.toISOString() : null,
          endDate: existing.endDate ? existing.endDate.toISOString() : null,
          nextMaintenanceDate: existing.nextMaintenanceDate ? existing.nextMaintenanceDate.toISOString() : null,
        },
        deletedBy: actor,
      });
      await prisma.contract.delete({ where: { id } });
    }
    revalidatePath("/admin/crm");
    revalidatePath("/admin/trash");
    revalidatePath("/admin");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/crm/contracts error:", err);
    return NextResponse.json({ error: "Không thể xóa hợp đồng" }, { status: 500 });
  }
}
