import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!" }, { status: 401 });
    }

    const body = await req.json();
    const staffId = Number(body.staffId);
    const name = String(body.name || "").trim();

    if (!staffId || Number.isNaN(staffId)) {
      return NextResponse.json({ error: "Thiếu thông tin nhân sự!" }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ error: "Vui lòng nhập tên chứng chỉ / bằng cấp!" }, { status: 400 });
    }

    let expiresAt: Date | null = null;
    if (body.expiresAt) {
      const parsed = new Date(body.expiresAt);
      if (!Number.isNaN(parsed.getTime())) {
        expiresAt = parsed;
      }
    }

    const created = await prisma.staffCertificate.create({
      data: {
        staffId,
        name,
        nameEn: body.nameEn ? String(body.nameEn).trim() : null,
        issuer: body.issuer ? String(body.issuer).trim() : null,
        year: body.year ? String(body.year).trim() : null,
        expiresAt,
        imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
      },
    });

    revalidatePath("/admin/staff");
    revalidatePath("/");

    return NextResponse.json({
      success: true,
      certificate: {
        ...created,
        expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
        createdAt: created.createdAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("POST /api/admin/staff/certificates error:", err);
    return NextResponse.json(
      { error: err?.message || "Không thể lưu chứng chỉ vào cơ sở dữ liệu" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID chứng chỉ cần xóa!" }, { status: 400 });
    }

    await prisma.staffCertificate.delete({ where: { id } });

    revalidatePath("/admin/staff");
    revalidatePath("/");

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/staff/certificates error:", err);
    return NextResponse.json(
      { error: err?.message || "Không thể xóa chứng chỉ" },
      { status: 500 }
    );
  }
}
