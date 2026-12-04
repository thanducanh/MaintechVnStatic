import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

function isSuperAdmin(session: any) {
  return session?.user?.username === "admin" || session?.user?.role === "SUPER_ADMIN";
}

export async function GET() {
  try {
    const session = await getSession();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: "Chỉ quản trị tối cao (admin) mới có quyền này!" }, { status: 403 });
    }

    const users = await prisma.adminUser.findMany({
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        permissions: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { id: "asc" },
    });

    return NextResponse.json({
      success: true,
      users: users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
      })),
    });
  } catch (err: any) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json({ error: "Không thể tải danh sách tài khoản" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: "Chỉ quản trị tối cao (admin) mới có quyền này!" }, { status: 403 });
    }

    const body = await req.json();
    const id = body.id ? Number(body.id) : null;
    const username = String(body.username || "").trim().toLowerCase();
    const fullName = body.fullName ? String(body.fullName).trim() : null;
    const password = String(body.password || "");
    const role = String(body.role || "STAFF").trim();
    const permissions = role === "SUPER_ADMIN" ? "all" : String(body.permissions || "dashboard").trim();
    const isActive = body.isActive !== false;

    if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) {
      return NextResponse.json(
        { error: "Tên đăng nhập phải từ 3–32 ký tự (chỉ chữ thường, số, ., _, -)" },
        { status: 400 }
      );
    }

    if (id) {
      const existing = await prisma.adminUser.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json({ error: "Không tìm thấy tài khoản!" }, { status: 404 });
      }
      if (existing.username === "admin") {
        if (username !== "admin") {
          return NextResponse.json({ error: "Không được đổi tên tài khoản mặc định 'admin'!" }, { status: 400 });
        }
        if (!isActive || role !== "SUPER_ADMIN") {
          return NextResponse.json({ error: "Không được khóa hoặc hạ quyền tài khoản mặc định 'admin'!" }, { status: 400 });
        }
      }

      const updateData: any = {
        username,
        fullName,
        role: existing.username === "admin" ? "SUPER_ADMIN" : role,
        permissions: existing.username === "admin" ? "all" : permissions,
        isActive: existing.username === "admin" ? true : isActive,
      };
      if (password.trim()) {
        if (password.length < 6) {
          return NextResponse.json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự!" }, { status: 400 });
        }
        updateData.passwordHash = await bcrypt.hash(password, 10);
      }

      const updated = await prisma.adminUser.update({
        where: { id },
        data: updateData,
        select: {
          id: true,
          username: true,
          fullName: true,
          role: true,
          permissions: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      revalidatePath("/admin/users");
      return NextResponse.json({
        success: true,
        user: {
          ...updated,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        },
      });
    } else {
      if (password.length < 6) {
        return NextResponse.json({ error: "Mật khẩu tài khoản mới phải có ít nhất 6 ký tự!" }, { status: 400 });
      }
      const passwordHash = await bcrypt.hash(password, 10);
      const created = await prisma.adminUser.create({
        data: {
          username,
          fullName,
          passwordHash,
          role,
          permissions,
          isActive,
        },
        select: {
          id: true,
          username: true,
          fullName: true,
          role: true,
          permissions: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      revalidatePath("/admin/users");
      return NextResponse.json({
        success: true,
        user: {
          ...created,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      });
    }
  } catch (err: any) {
    console.error("POST /api/admin/users error:", err);
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Tên đăng nhập này đã tồn tại!" }, { status: 400 });
    }
    return NextResponse.json({ error: err?.message || "Không thể lưu tài khoản" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: "Chỉ quản trị tối cao (admin) mới có quyền này!" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: "Thiếu ID tài khoản!" }, { status: 400 });
    }

    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản!" }, { status: 404 });
    }
    if (target.username === "admin") {
      return NextResponse.json({ error: "Không thể xóa tài khoản mặc định 'admin'!" }, { status: 400 });
    }
    if (target.id === session?.user?.id) {
      return NextResponse.json({ error: "Không thể tự xóa tài khoản đang đăng nhập!" }, { status: 400 });
    }

    await prisma.adminUser.delete({ where: { id } });
    revalidatePath("/admin/users");
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/users error:", err);
    return NextResponse.json({ error: "Không thể xóa tài khoản" }, { status: 500 });
  }
}
