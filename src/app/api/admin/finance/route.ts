import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";
import { moveToErpTrash } from "@/lib/erp-trash";

function parseDate(val: any, fallbackNow = false): Date | null {
  if (!val) return fallbackNow ? new Date() : null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return fallbackNow ? new Date() : null;
  return d;
}

const INCLUDE_CONTRACT = {
  contract: {
    select: {
      id: true,
      contractCode: true,
      title: true,
      customer: { select: { companyName: true } },
    },
  },
};

function isApprover(session: any): boolean {
  const u = session?.user;
  return u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";
}

function serializeRecord(record: any) {
  return {
    ...record,
    recordDate: record.recordDate.toISOString(),
    dueDate: record.dueDate ? record.dueDate.toISOString() : null,
    approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();

    let itemsJson: string | null = null;
    let computedAmount = Number(String(body.amountVnd || "0").replace(/[^\d.]/g, "")) || 0;

    if (Array.isArray(body.items) && body.items.length > 0) {
      const cleanItems = body.items
        .filter((it: any) => String(it?.label || "").trim())
        .map((it: any, idx: number) => ({
          id: String(it.id || `item-${Date.now()}-${idx}`),
          label: String(it.label).trim(),
          sublabel: it.sublabel ? String(it.sublabel).trim() : "",
          amountVnd: Number(String(it.amountVnd || "0").replace(/[^\d.]/g, "")) || 0,
          paid: Boolean(it.paid),
          paidAt: it.paidAt || null,
        }));
      if (cleanItems.length > 0) {
        itemsJson = JSON.stringify(cleanItems);
        const sumItems = cleanItems.reduce((s: number, it: any) => s + it.amountVnd, 0);
        if (sumItems > 0) computedAmount = sumItems;
      }
    } else if (typeof body.itemsJson === "string" && body.itemsJson.trim()) {
      itemsJson = body.itemsJson;
    }

    if (!title) {
      return NextResponse.json({ error: "Vui lòng nhập Nội dung khoản thu/chi!" }, { status: 400 });
    }
    if (computedAmount <= 0) {
      return NextResponse.json({ error: "Số tiền phải lớn hơn 0!" }, { status: 400 });
    }

    const type = body.type === "CHI" ? "CHI" : "THU";
    const contractId = body.contractId ? Number(body.contractId) : null;
    const actor = String((session as any)?.user?.username || "admin");
    const approver = isApprover(session);

    let requestedStatus = String(body.status || "Đã thanh toán").trim();
    if (!approver && requestedStatus === "Đã thanh toán") {
      requestedStatus = type === "CHI" ? "Chờ chi" : "Công nợ (Chờ thu)";
    }

    const baseData = {
      code: body.code ? String(body.code).trim() : null,
      type,
      category: String(body.category || (type === "THU" ? "Thanh toán hợp đồng" : "Chi phí dự án")).trim(),
      title,
      amountVnd: computedAmount,
      status: requestedStatus,
      recordDate: parseDate(body.recordDate, true) || new Date(),
      dueDate: parseDate(body.dueDate, false),
      contractId: contractId && !Number.isNaN(contractId) ? contractId : null,
      itemsJson,
      notes: body.notes ? String(body.notes).trim() : null,
      updatedBy: actor,
    };

    const record = body.id
      ? await prisma.financeRecord.update({
          where: { id: Number(body.id) },
          data: {
            ...baseData,
            ...(approver ? {} : { approvalStatus: "Chờ duyệt", approvedBy: null, approvedAt: null }),
          },
          include: INCLUDE_CONTRACT,
        })
      : await prisma.financeRecord.create({
          data: {
            ...baseData,
            createdBy: actor,
            approvalStatus: approver ? "Đã duyệt" : "Chờ duyệt",
            approvedBy: approver ? actor : null,
            approvedAt: approver ? new Date() : null,
          },
          include: INCLUDE_CONTRACT,
        });

    revalidatePath("/admin/finance");
    revalidatePath("/admin");

    return NextResponse.json({ success: true, record: serializeRecord(record) });
  } catch (err: any) {
    console.error("POST /api/admin/finance error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Mã phiếu thu/chi này đã tồn tại!" }, { status: 400 });
    }
    return NextResponse.json({ error: err?.message || "Không thể lưu phiếu tài chính" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();

    // Action -1: Approve or Reject a pending Finance record (Director / Manager ONLY)
    if (body.action === "approve" || body.action === "reject") {
      if (!isApprover(session)) {
        return NextResponse.json(
          { error: "Chỉ Giám đốc hoặc Quản lý cấp cao mới có quyền phê duyệt phiếu!" },
          { status: 403 }
        );
      }
      const id = Number(body.id);
      if (!id || Number.isNaN(id)) {
        return NextResponse.json({ error: "Thiếu ID phiếu!" }, { status: 400 });
      }
      const actor = String((session as any)?.user?.username || "admin");
      const record = await prisma.financeRecord.update({
        where: { id },
        data: {
          approvalStatus: body.action === "approve" ? "Đã duyệt" : "Từ chối",
          approvedBy: actor,
          approvedAt: new Date(),
          updatedBy: actor,
        },
        include: INCLUDE_CONTRACT,
      });
      revalidatePath("/admin/finance");
      revalidatePath("/admin");
      return NextResponse.json({ success: true, record: serializeRecord(record) });
    }

    // Action 0: 1-click sync a Document's renewal fee into Finance Payable ("Chờ chi")
    if (body.action === "syncDocFee") {
      const docId = Number(body.docId);
      if (!docId || Number.isNaN(docId)) {
        return NextResponse.json({ error: "Thiếu ID hồ sơ!" }, { status: 400 });
      }
      const doc = await prisma.companyDocument.findUnique({ where: { id: docId } });
      if (!doc || (doc.feeVnd || 0) <= 0) {
        return NextResponse.json({ error: "Hồ sơ không tồn tại hoặc chưa có phí duy trì!" }, { status: 400 });
      }
      const finCode = `PHI-${doc.code || `DOC-${doc.id}`}`;
      const isThu = Boolean(doc.notes && /\[DONG_TIEN:\s*THU\]/i.test(doc.notes));
      const existing = await prisma.financeRecord.findUnique({ where: { code: finCode } });
      const record = existing
        ? await prisma.financeRecord.update({
            where: { id: existing.id },
            data: {
              type: isThu ? "THU" : "CHI",
              category: isThu ? "Thanh toán hợp đồng" : "Phí duy trì & Pháp lý",
              title: isThu ? `Thu hợp đồng: ${doc.title}` : `Phí duy trì / Gia hạn: ${doc.title}`,
              amountVnd: doc.feeVnd,
              dueDate: doc.expiresAt,
              notes: `Đồng bộ đối chiếu từ Giấy tờ & HĐ (${doc.code || `ID ${doc.id}`}) • Đối tác: ${doc.partyName || "—"}`,
            },
            include: INCLUDE_CONTRACT,
          })
        : await prisma.financeRecord.create({
            data: {
              code: finCode,
              type: isThu ? "THU" : "CHI",
              category: isThu ? "Thanh toán hợp đồng" : "Phí duy trì & Pháp lý",
              title: isThu ? `Thu hợp đồng: ${doc.title}` : `Phí duy trì / Gia hạn: ${doc.title}`,
              amountVnd: doc.feeVnd,
              status: isThu ? "Công nợ (Chờ thu)" : "Chờ chi",
              recordDate: doc.signedDate || new Date(),
              dueDate: doc.expiresAt,
              notes: `Đồng bộ đối chiếu từ Giấy tờ & HĐ (${doc.code || `ID ${doc.id}`}) • Đối tác: ${doc.partyName || "—"}`,
            },
            include: INCLUDE_CONTRACT,
          });

      revalidatePath("/admin/finance");
      revalidatePath("/admin");
      return NextResponse.json({ success: true, record: serializeRecord(record) });
    }

    // Action 1: Generate monthly payroll debt automatically from active Staff
    if (body.action === "generatePayroll") {
      const now = new Date();
      const month = now.getMonth() + 1;
      const year = now.getFullYear();
      const code = `LUONG-${year}-${String(month).padStart(2, "0")}`;

      const existing = await prisma.financeRecord.findUnique({ where: { code } });
      if (existing) {
        return NextResponse.json({ error: `Kỳ nợ lương tháng ${month}/${year} đã được tạo rồi!` }, { status: 400 });
      }

      const activeStaff = await prisma.staff.findMany({
        where: { status: "Đang làm việc" },
        orderBy: { displayOrder: "asc" },
      });

      if (activeStaff.length === 0) {
        return NextResponse.json({ error: "Chưa có nhân sự đang làm việc để tạo bảng lương!" }, { status: 400 });
      }

      const items = activeStaff.map((s) => ({
        id: `staff-${s.id}`,
        label: s.fullName,
        sublabel: `${s.roleVi} • ${s.department}`,
        amountVnd: s.monthlySalaryVnd || 0,
        paid: false,
        paidAt: null,
      }));
      const totalSalary = items.reduce((sum, it) => sum + it.amountVnd, 0);

      // Default payday: 5th of next month
      const dueDate = new Date(year, month, 5);
      const record = await prisma.financeRecord.create({
        data: {
          code,
          type: "CHI",
          category: "Nợ lương nhân viên",
          title: `Bảng lương nhân sự tháng ${String(month).padStart(2, "0")}/${year}`,
          amountVnd: totalSalary > 0 ? totalSalary : 1,
          status: "Chờ chi",
          recordDate: new Date(year, month - 1, 1),
          dueDate,
          itemsJson: JSON.stringify(items),
          notes: "Tự động tổng hợp từ danh sách nhân sự đang làm việc. Bấm vào để trả lương từng người.",
        },
        include: INCLUDE_CONTRACT,
      });

      revalidatePath("/admin/finance");
      revalidatePath("/admin");
      return NextResponse.json({ success: true, record: serializeRecord(record) });
    }

    // Action 2: Toggle paid status of a single person/item inside a debt breakdown
    if (body.action === "toggleItem") {
      const id = Number(body.id);
      const itemId = String(body.itemId || "");
      const existing = await prisma.financeRecord.findUnique({ where: { id } });
      if (!existing || !existing.itemsJson) {
        return NextResponse.json({ error: "Không tìm thấy chi tiết khoản nợ!" }, { status: 404 });
      }

      const items = JSON.parse(existing.itemsJson);
      const updatedItems = items.map((it: any) =>
        it.id === itemId
          ? { ...it, paid: !it.paid, paidAt: !it.paid ? new Date().toISOString() : null }
          : it
      );

      const allPaid = updatedItems.every((it: any) => it.paid);
      const anyPaid = updatedItems.some((it: any) => it.paid);
      const nextStatus = allPaid ? "Đã thanh toán" : anyPaid ? "Đang trả dần" : "Chờ chi";

      const updated = await prisma.financeRecord.update({
        where: { id },
        data: {
          itemsJson: JSON.stringify(updatedItems),
          status: nextStatus,
        },
        include: INCLUDE_CONTRACT,
      });

      revalidatePath("/admin/finance");
      revalidatePath("/admin");
      return NextResponse.json({ success: true, record: serializeRecord(updated) });
    }

    // Action 3: Simple mark whole record as paid (or revert back to unpaid) + save payment method
    const id = Number(body.id);
    const status = String(body.status || "Đã thanh toán").trim();
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID phiếu!" }, { status: 400 });
    }

    const existing = await prisma.financeRecord.findUnique({ where: { id } });
    let nextItemsJson = existing?.itemsJson || null;
    if (status === "Đã thanh toán" && nextItemsJson) {
      try {
        const items = JSON.parse(nextItemsJson).map((it: any) => ({
          ...it,
          paid: true,
          paidAt: it.paidAt || new Date().toISOString(),
        }));
        nextItemsJson = JSON.stringify(items);
      } catch {}
    }

    let nextNotes = existing?.notes || null;
    if (typeof body.paymentMethodTag === "string") {
      const cleaned = (existing?.notes || "").replace(/\[PTTT:[^\]]*\]\s*/g, "").trim();
      const tag = body.paymentMethodTag.trim();
      nextNotes = tag ? `[PTTT: ${tag}]${cleaned ? ` ${cleaned}` : ""}` : cleaned || null;
    }

    const actor = String((session as any)?.user?.username || "admin");
    const updated = await prisma.financeRecord.update({
      where: { id },
      data: { status, itemsJson: nextItemsJson, notes: nextNotes, updatedBy: actor },
      include: INCLUDE_CONTRACT,
    });

    revalidatePath("/admin/finance");
    revalidatePath("/admin");

    return NextResponse.json({ success: true, record: serializeRecord(updated) });
  } catch (err: any) {
    console.error("PATCH /api/admin/finance error:", err);
    return NextResponse.json({ error: "Không thể cập nhật trạng thái" }, { status: 500 });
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
      return NextResponse.json({ error: "Thiếu ID phiếu cần xóa!" }, { status: 400 });
    }

    const existing = await prisma.financeRecord.findUnique({ where: { id } });
    if (existing) {
      const actor = String((session as any)?.user?.username || "admin");
      const vnd = new Intl.NumberFormat("vi-VN").format(Math.round(existing.amountVnd)) + " đ";
      await moveToErpTrash({
        entityType: "FINANCE",
        title: existing.title,
        summary: `${existing.type} ${existing.type === "THU" ? "+" : "-"}${vnd} • ${existing.code || existing.category} • ${existing.status}`,
        payload: {
          ...existing,
          recordDate: existing.recordDate.toISOString(),
          dueDate: existing.dueDate ? existing.dueDate.toISOString() : null,
          approvedAt: existing.approvedAt ? existing.approvedAt.toISOString() : null,
        },
        deletedBy: actor,
      });
      await prisma.financeRecord.delete({ where: { id } });
    }
    revalidatePath("/admin/finance");
    revalidatePath("/admin/trash");
    revalidatePath("/admin");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/finance error:", err);
    return NextResponse.json({ error: "Không thể xóa phiếu tài chính" }, { status: 500 });
  }
}
