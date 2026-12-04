import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const companyName = String(body.companyName || "").trim();
    if (!companyName) {
      return NextResponse.json({ error: "Vui lòng nhập Tên công ty khách hàng!" }, { status: 400 });
    }

    const data = {
      code: body.code ? String(body.code).trim() : null,
      companyName,
      industry: String(body.industry || "Cảng biển & Logistics").trim(),
      contactPerson: body.contactPerson ? String(body.contactPerson).trim() : null,
      phone: body.phone ? String(body.phone).trim() : null,
      email: body.email ? String(body.email).trim() : null,
      address: body.address ? String(body.address).trim() : null,
      taxCode: body.taxCode ? String(body.taxCode).trim() : null,
      notes: body.notes ? String(body.notes).trim() : null,
    };

    const record = body.id
      ? await prisma.customer.update({ where: { id: Number(body.id) }, data })
      : await prisma.customer.create({ data });

    revalidatePath("/admin/crm");
    revalidatePath("/admin");

    return NextResponse.json({
      success: true,
      customer: {
        ...record,
        createdAt: record.createdAt.toISOString(),
        updatedAt: record.updatedAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("POST /api/admin/crm/customers error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Mã khách hàng này đã tồn tại!" }, { status: 400 });
    }
    return NextResponse.json({ error: err?.message || "Không thể lưu khách hàng" }, { status: 500 });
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
      return NextResponse.json({ error: "Thiếu ID khách hàng!" }, { status: 400 });
    }

    await prisma.customer.delete({ where: { id } });
    revalidatePath("/admin/crm");
    revalidatePath("/admin");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/crm/customers error:", err);
    return NextResponse.json({ error: "Không thể xóa khách hàng" }, { status: 500 });
  }
}
