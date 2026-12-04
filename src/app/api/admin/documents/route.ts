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

function canManageTemplates(session: any) {
  const u = session?.user;
  return u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";
}

function detectCashflowType(explicitType: any, notes: string | null | undefined): "THU" | "CHI" {
  if (explicitType === "THU") return "THU";
  if (explicitType === "CHI") return "CHI";
  if (notes && /\[DONG_TIEN:\s*THU\]/i.test(notes)) return "THU";
  return "CHI";
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Vui lòng nhập Tên giấy tờ / hợp đồng!" }, { status: 400 });
    }

    const category = String(body.category || "Hợp đồng kinh doanh").trim();
    if (category === "Biểu mẫu chuẩn" && !canManageTemplates(session)) {
      return NextResponse.json(
        { error: "Chỉ Giám đốc / Quản lý mới được phép thêm hoặc sửa Biểu mẫu chuẩn!" },
        { status: 403 }
      );
    }

    if (body.id) {
      const existing = await prisma.companyDocument.findUnique({ where: { id: Number(body.id) } });
      if (existing?.category === "Biểu mẫu chuẩn" && !canManageTemplates(session)) {
        return NextResponse.json(
          { error: "Chỉ Giám đốc / Quản lý mới được phép chỉnh sửa Biểu mẫu chuẩn!" },
          { status: 403 }
        );
      }
    }

    const actorUsername = String((session as any)?.user?.username || "admin");
    const approver = canManageTemplates(session);
    let requestedStatus = String(body.status || "Bản nháp").trim();
    if (!approver && requestedStatus === "Đã ký bản gốc") {
      requestedStatus = "Chờ ký";
    }

    const data = {
      code: body.code ? String(body.code).trim() : null,
      title,
      category,
      status: requestedStatus,
      partyName: body.partyName ? String(body.partyName).trim() : null,
      signedDate: parseOptionalDate(body.signedDate),
      expiresAt: parseOptionalDate(body.expiresAt),
      feeVnd: Number(body.feeVnd) || 0,
      contentHtml: typeof body.contentHtml === "string" ? body.contentHtml : null,
      fileUrls: Array.isArray(body.files)
        ? JSON.stringify(body.files)
        : typeof body.fileUrls === "string"
        ? body.fileUrls
        : null,
      notes: body.notes ? String(body.notes).trim() : null,
      updatedBy: actorUsername,
    };

    const record = body.id
      ? await prisma.companyDocument.update({
          where: { id: Number(body.id) },
          data: {
            ...data,
            ...(approver ? {} : { approvalStatus: "Chờ duyệt", approvedBy: null, approvedAt: null }),
          },
        })
      : await prisma.companyDocument.create({
          data: {
            ...data,
            createdBy: actorUsername,
            approvalStatus: approver ? "Đã duyệt" : "Chờ duyệt",
            approvedBy: approver ? actorUsername : null,
            approvedAt: approver ? new Date() : null,
          },
        });

    // Auto-sync renewal/maintenance fee (> 0) to Finance ONLY when due within 60 days (2 months) or no expiry set
    const in60Days = Date.now() + 60 * 24 * 60 * 60 * 1000;
    const isDueSoon = !record.expiresAt || record.expiresAt.getTime() <= in60Days;
    if (record.category !== "Biểu mẫu chuẩn" && (record.feeVnd || 0) > 0 && isDueSoon) {
      const flowType = detectCashflowType(body.cashflowType, record.notes);
      const finCode = `PHI-${record.code || `DOC-${record.id}`}`;
      const finTitle =
        flowType === "THU"
          ? `Thu hợp đồng: ${record.title}`
          : `Phí duy trì / Gia hạn: ${record.title}`;
      const finCategory =
        flowType === "THU" ? "Thanh toán hợp đồng" : "Phí duy trì & Pháp lý";
      const finStatus = flowType === "THU" ? "Công nợ (Chờ thu)" : "Chờ chi";
      const existingFin = await prisma.financeRecord.findUnique({ where: { code: finCode } });
      if (existingFin) {
        await prisma.financeRecord
          .update({
            where: { id: existingFin.id },
            data: {
              type: flowType,
              category: finCategory,
              title: finTitle,
              amountVnd: record.feeVnd,
              dueDate: record.expiresAt,
              notes: `Tự động đồng bộ từ Giấy tờ & HĐ (${record.code || `ID ${record.id}`}) • Đối tác: ${record.partyName || "—"}`,
            },
          })
          .catch(() => {});
      } else {
        await prisma.financeRecord
          .create({
            data: {
              code: finCode,
              type: flowType,
              category: finCategory,
              title: finTitle,
              amountVnd: record.feeVnd,
              status: finStatus,
              recordDate: record.signedDate || new Date(),
              dueDate: record.expiresAt,
              notes: `Tự động đồng bộ từ Giấy tờ & HĐ (${record.code || `ID ${record.id}`}) • Đối tác: ${record.partyName || "—"}`,
            },
          })
          .catch(() => {});
      }
      revalidatePath("/admin/finance");
    }

    revalidatePath("/admin/documents");
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      document: {
        ...record,
        signedDate: record.signedDate ? record.signedDate.toISOString() : null,
        expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
        approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("POST /api/admin/documents error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Mã hồ sơ / hợp đồng này đã tồn tại!" }, { status: 400 });
    }
    return NextResponse.json({ error: err?.message || "Không thể lưu hồ sơ" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const actor = String((session as any)?.user?.username || "admin");
    const approver = canManageTemplates(session);

    // Action: Save editable Maintech default company profile (Director / Manager only)
    if (body.action === "saveProfile") {
      if (!approver) {
        return NextResponse.json(
          { error: "Chỉ Giám đốc / Quản lý mới được phép sửa cấu hình mặc định Maintech!" },
          { status: 403 }
        );
      }
      const profilePayload = {
        companyName: String(body.profile?.companyName || "CÔNG TY TNHH MAINTECH VIETNAM").trim(),
        address: String(body.profile?.address || "").trim(),
        taxCode: String(body.profile?.taxCode || "").trim(),
        phone: String(body.profile?.phone || "").trim(),
        email: String(body.profile?.email || "").trim(),
        representative: String(body.profile?.representative || "").trim(),
        repTitle: String(body.profile?.repTitle || "").trim(),
        bankAccount: String(body.profile?.bankAccount || "").trim(),
        bankName: String(body.profile?.bankName || "").trim(),
      };
      await prisma.companyDocument.upsert({
        where: { code: "SYSTEM-MAINTECH-PROFILE" },
        update: {
          title: "Cấu hình thông tin mặc định Maintech Vietnam",
          category: "Cấu hình hệ thống",
          status: "Đang áp dụng",
          notes: JSON.stringify(profilePayload),
          updatedBy: actor,
        },
        create: {
          code: "SYSTEM-MAINTECH-PROFILE",
          title: "Cấu hình thông tin mặc định Maintech Vietnam",
          category: "Cấu hình hệ thống",
          status: "Đang áp dụng",
          notes: JSON.stringify(profilePayload),
          createdBy: actor,
          updatedBy: actor,
          approvalStatus: "Đã duyệt",
          approvedBy: actor,
          approvedAt: new Date(),
        },
      });
      revalidatePath("/admin/documents");
      return NextResponse.json({ success: true, profile: profilePayload });
    }

    // Action: Save Director's reusable E-Signature (PNG data URL)
    if (body.action === "saveSignature") {
      if (!approver) {
        return NextResponse.json(
          { error: "Chỉ Giám đốc / Quản lý cấp cao mới được phép lưu chữ ký điện tử!" },
          { status: 403 }
        );
      }
      const dataUrl = String(body.signatureDataUrl || "").trim();
      if (!dataUrl.startsWith("data:image/")) {
        return NextResponse.json({ error: "Dữ liệu chữ ký không hợp lệ!" }, { status: 400 });
      }
      const sigPayload = {
        signatureDataUrl: dataUrl,
        signerName: String(body.signerName || "Nguyễn Đình Thanh").trim(),
        signerTitle: String(body.signerTitle || "Tổng Giám đốc").trim(),
        updatedAt: new Date().toISOString(),
        updatedBy: actor,
      };
      await prisma.companyDocument.upsert({
        where: { code: "SYSTEM-DIRECTOR-SIGNATURE" },
        update: {
          title: "Chữ ký điện tử Ban Giám đốc",
          category: "Cấu hình hệ thống",
          status: "Đang áp dụng",
          contentHtml: dataUrl,
          notes: JSON.stringify({
            signerName: sigPayload.signerName,
            signerTitle: sigPayload.signerTitle,
            updatedAt: sigPayload.updatedAt,
            updatedBy: actor,
          }),
          updatedBy: actor,
        },
        create: {
          code: "SYSTEM-DIRECTOR-SIGNATURE",
          title: "Chữ ký điện tử Ban Giám đốc",
          category: "Cấu hình hệ thống",
          status: "Đang áp dụng",
          contentHtml: dataUrl,
          notes: JSON.stringify({
            signerName: sigPayload.signerName,
            signerTitle: sigPayload.signerTitle,
            updatedAt: sigPayload.updatedAt,
            updatedBy: actor,
          }),
          createdBy: actor,
          updatedBy: actor,
          approvalStatus: "Đã duyệt",
          approvedBy: actor,
          approvedAt: new Date(),
        },
      });
      revalidatePath("/admin/approvals");
      revalidatePath("/admin/documents");
      return NextResponse.json({ success: true, signature: sigPayload });
    }

    // Action: Digitally Sign & Approve a Contract / Document (Director / Manager only)
    if (body.action === "sign") {
      if (!approver) {
        return NextResponse.json(
          { error: "Chỉ Giám đốc / Quản lý cấp cao mới có quyền ký duyệt hợp đồng!" },
          { status: 403 }
        );
      }
      const id = Number(body.id);
      if (!id || Number.isNaN(id)) {
        return NextResponse.json({ error: "Thiếu ID hồ sơ cần ký!" }, { status: 400 });
      }
      const dataUrl = String(body.signatureDataUrl || "").trim();
      if (!dataUrl.startsWith("data:image/")) {
        return NextResponse.json({ error: "Vui lòng vẽ hoặc chọn chữ ký điện tử trước khi ký!" }, { status: 400 });
      }
      const existing = await prisma.companyDocument.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: "Không tìm thấy hồ sơ!" }, { status: 404 });
      }
      const signerName = String(body.signerName || "Nguyễn Đình Thanh").trim();
      const signerTitle = String(body.signerTitle || "Tổng Giám đốc").trim();
      const signedAt = new Date();
      const eSignMeta = {
        signerName,
        signerTitle,
        signedBy: actor,
        signedAt: signedAt.toISOString(),
        signatureDataUrl: dataUrl,
      };
      const cleanedNotes = (existing.notes || "").replace(/\[E_SIGN:\{[\s\S]*?\}\]\s*/g, "").trim();
      const nextNotes = `[E_SIGN:${JSON.stringify(eSignMeta)}]${cleanedNotes ? ` ${cleanedNotes}` : ""}`;

      const record = await prisma.companyDocument.update({
        where: { id },
        data: {
          status: "Đã ký bản gốc",
          approvalStatus: "Đã duyệt",
          approvedBy: actor,
          approvedAt: signedAt,
          signedDate: existing.signedDate || signedAt,
          notes: nextNotes,
          updatedBy: actor,
        },
      });

      revalidatePath("/admin/approvals");
      revalidatePath("/admin/documents");
      revalidatePath("/admin");

      return NextResponse.json({
        success: true,
        document: {
          ...record,
          signedDate: record.signedDate ? record.signedDate.toISOString() : null,
          expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
          approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
          createdAt: record.createdAt.toISOString(),
          updatedAt: record.updatedAt.toISOString(),
        },
      });
    }

    const id = Number(body.id);
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID hồ sơ!" }, { status: 400 });
    }

    // Action: Renew a renewable contract / document (extend expiresAt + log history + optional Finance record)
    if (body.action === "renew") {
      const existing = await prisma.companyDocument.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: "Không tìm thấy hồ sơ!" }, { status: 404 });
      }
      const newExpiresAt = parseOptionalDate(body.newExpiresAt);
      if (!newExpiresAt) {
        return NextResponse.json({ error: "Vui lòng chọn ngày hết hạn mới hợp lệ!" }, { status: 400 });
      }
      const feeVnd = Math.max(0, Number(String(body.feeVnd || "0").replace(/[^\d.]/g, "")) || 0);
      const paymentMethodTag = String(body.paymentMethodTag || "").trim();
      const renewNote = String(body.note || "").trim();

      // Parse existing renewal history stored cleanly in notes
      let history: any[] = [];
      const rawNotes = existing.notes || "";
      const match = rawNotes.match(/\[RENEWAL_HISTORY:(\[[\s\S]*?\])\]/);
      if (match) {
        try {
          const parsed = JSON.parse(match[1]);
          if (Array.isArray(parsed)) history = parsed;
        } catch {}
      }
      const cleanNotes = rawNotes.replace(/\[RENEWAL_HISTORY:\[[\s\S]*?\]\]\s*/g, "").trim();

      let createdFinance: any = null;
      let finCode: string | null = null;
      const flowType = detectCashflowType(body.cashflowType, existing.notes);
      if (feeVnd > 0) {
        const baseDocCode = existing.code || `DOC-${existing.id}`;
        const yearStr = String(newExpiresAt.getFullYear());
        let candidateCode = `GH-${baseDocCode}-${yearStr}`;
        const clash = await prisma.financeRecord.findUnique({ where: { code: candidateCode } });
        if (clash) {
          candidateCode = `GH-${baseDocCode}-${yearStr}-${String(Date.now()).slice(-4)}`;
        }
        finCode = candidateCode;
        const pad = (n: number) => String(n).padStart(2, "0");
        const expVn = `${pad(newExpiresAt.getDate())}/${pad(newExpiresAt.getMonth() + 1)}/${newExpiresAt.getFullYear()}`;
        const finNotes = `${paymentMethodTag ? `[PTTT: ${paymentMethodTag}] ` : ""}Gia hạn hồ sơ ${baseDocCode} đến ${expVn}${renewNote ? ` • ${renewNote}` : ""}`;

        createdFinance = await prisma.financeRecord.create({
          data: {
            code: finCode,
            type: flowType,
            category: flowType === "THU" ? "Thanh toán hợp đồng" : "Phí duy trì & Pháp lý",
            title:
              flowType === "THU"
                ? `Thu gia hạn HĐ: ${existing.title} (đến ${expVn})`
                : `Gia hạn: ${existing.title} (đến ${expVn})`,
            amountVnd: feeVnd,
            status: approver ? "Đã thanh toán" : flowType === "THU" ? "Công nợ (Chờ thu)" : "Chờ chi",
            recordDate: new Date(),
            dueDate: newExpiresAt,
            notes: finNotes,
            createdBy: actor,
            updatedBy: actor,
            approvalStatus: approver ? "Đã duyệt" : "Chờ duyệt",
            approvedBy: approver ? actor : null,
            approvedAt: approver ? new Date() : null,
          },
        });
      }

      history.unshift({
        at: new Date().toISOString(),
        fromDate: existing.expiresAt ? existing.expiresAt.toISOString() : null,
        toDate: newExpiresAt.toISOString(),
        feeVnd,
        paymentMethod: paymentMethodTag || "",
        by: actor,
        note: renewNote,
        financeCode: finCode,
      });

      const nextNotes = `[RENEWAL_HISTORY:${JSON.stringify(history)}]${cleanNotes ? ` ${cleanNotes}` : ""}`;
      const record = await prisma.companyDocument.update({
        where: { id },
        data: {
          expiresAt: newExpiresAt,
          ...(feeVnd > 0 ? { feeVnd } : {}),
          status: existing.status === "Hết hiệu lực" ? "Đã ký bản gốc" : existing.status,
          notes: nextNotes,
          updatedBy: actor,
          ...(approver ? {} : { approvalStatus: "Chờ duyệt", approvedBy: null, approvedAt: null }),
        },
      });

      revalidatePath("/admin/documents");
      revalidatePath("/admin/finance");
      revalidatePath("/admin");

      return NextResponse.json({
        success: true,
        document: {
          ...record,
          signedDate: record.signedDate ? record.signedDate.toISOString() : null,
          expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
          approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
          createdAt: record.createdAt.toISOString(),
          updatedAt: record.updatedAt.toISOString(),
        },
        financeRecord: createdFinance
          ? {
              id: createdFinance.id,
              code: createdFinance.code,
              title: createdFinance.title,
              amountVnd: createdFinance.amountVnd,
              status: createdFinance.status,
              recordDate: createdFinance.recordDate.toISOString(),
              dueDate: createdFinance.dueDate ? createdFinance.dueDate.toISOString() : null,
              notes: createdFinance.notes,
            }
          : null,
      });
    }

    if (!approver) {
      return NextResponse.json(
        { error: "Chỉ Giám đốc hoặc Quản lý cấp cao mới có quyền phê duyệt hồ sơ / hợp đồng!" },
        { status: 403 }
      );
    }

    const isApprove = body.action === "approve";
    const record = await prisma.companyDocument.update({
      where: { id },
      data: {
        approvalStatus: isApprove ? "Đã duyệt" : "Từ chối",
        approvedBy: actor,
        approvedAt: new Date(),
        updatedBy: actor,
      },
    });

    revalidatePath("/admin/documents");
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      document: {
        ...record,
        signedDate: record.signedDate ? record.signedDate.toISOString() : null,
        expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
        approvedAt: record.approvedAt ? record.approvedAt.toISOString() : null,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("PATCH /api/admin/documents error:", err);
    return NextResponse.json({ error: "Không thể cập nhật phê duyệt!" }, { status: 500 });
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
      return NextResponse.json({ error: "Thiếu ID hồ sơ cần xóa!" }, { status: 400 });
    }

    const existing = await prisma.companyDocument.findUnique({ where: { id } });
    if (existing?.category === "Biểu mẫu chuẩn" && !canManageTemplates(session)) {
      return NextResponse.json(
        { error: "Chỉ Giám đốc / Quản lý mới được phép xóa Biểu mẫu chuẩn!" },
        { status: 403 }
      );
    }

    if (existing) {
      const actor = String((session as any)?.user?.username || "admin");
      await moveToErpTrash({
        entityType: "DOCUMENT",
        title: existing.title,
        summary: `${existing.code || "—"} • ${existing.category}${existing.partyName ? ` • ${existing.partyName}` : ""}`,
        payload: {
          ...existing,
          signedDate: existing.signedDate ? existing.signedDate.toISOString() : null,
          expiresAt: existing.expiresAt ? existing.expiresAt.toISOString() : null,
          approvedAt: existing.approvedAt ? existing.approvedAt.toISOString() : null,
        },
        deletedBy: actor,
      });
      await prisma.companyDocument.delete({ where: { id } });
    }
    revalidatePath("/admin/documents");
    revalidatePath("/admin/trash");
    revalidatePath("/admin");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/documents error:", err);
    return NextResponse.json({ error: "Không thể xóa hồ sơ" }, { status: 500 });
  }
}
