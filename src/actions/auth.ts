"use server";
import { encrypt, decrypt } from "@/lib/session";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

const withTimeout = <T>(promise: Promise<T>, ms: number) => {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error("Database Timeout")), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
};

export async function login(formData: FormData) {
  try {
    const rawUsername = formData.get("username") as string;
    const password = formData.get("password") as string;

    if (!rawUsername || !password) return { error: "Vui lòng nhập đầy đủ thông tin" };

    const username = rawUsername.trim().toLowerCase();

    // 1 DB Roundtrip: find user
    let user = await withTimeout(
      prisma.adminUser.findUnique({ where: { username } }),
      8000
    );

    if (!user) {
      if (username === "admin" && (password === "Admin123" || password === "Admin@123456")) {
        const hash = await bcrypt.hash(password, 10);
        user = await withTimeout(
          prisma.adminUser.create({ data: { username: "admin", passwordHash: hash } }),
          8000
        );
      } else {
        return { error: "Sai tên đăng nhập" };
      }
    } else {
      if (!user.isActive) {
        return { error: "Tài khoản này đang bị tạm khóa!" };
      }
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return { error: "Sai mật khẩu" };
      }
    }
      
    const remember = formData.get("remember") === "on";
    const expiresIn = remember ? "30d" : "24h";
    const session = await encrypt(
      {
        user: {
          id: user.id,
          username: user.username,
          fullName: user.fullName || user.username,
          role: user.username === "admin" ? "SUPER_ADMIN" : user.role,
          permissions: user.username === "admin" ? "all" : user.permissions,
        },
      },
      expiresIn
    );
    const c = await cookies();
    const h = await headers();
    const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const origin = h.get("origin") || h.get("referer") || "";
    const isHttps = forwardedProto === "https" || origin.startsWith("https://");
    const maxAge = remember ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
    c.set("session", session, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge,
    });
    return { success: true };
  } catch (err: any) {
    console.error("Login Error:", err);
    if (err.message === "Database Timeout") {
      return { error: "Kết nối đến cơ sở dữ liệu thất bại do mạng chậm. Vui lòng thử lại!" };
    }
    return { error: `[Lỗi Hệ Thống]: ${err.message || "Không rõ nguyên nhân"}` };
  }
}

export async function logout() {
  const c = await cookies();
  c.delete("session");
}

export async function getSession() {
  const c = await cookies();
  const session = c.get("session")?.value;
  if (!session) return null;
  return await decrypt(session);
}


export async function changePassword(formData: FormData) {
  try {
    const sessionData = await getSession();
    if (!sessionData) return { error: "Không được phép" };

    const oldPassword = formData.get("oldPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const rawNewUsername = formData.get("newUsername") as string;

    if (!oldPassword || !newPassword || !rawNewUsername) return { error: "Vui lòng nhập đủ thông tin" };

    const newUsername = rawNewUsername.trim().toLowerCase();

    const user = await prisma.adminUser.findUnique({ where: { id: sessionData.user.id } });
    if (!user) return { error: "Không tìm thấy tài khoản" };

    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isMatch) return { error: "Mật khẩu cũ không chính xác" };

    if (user.username === "admin" && newUsername !== "admin") {
      return { error: "Không thể đổi tên đăng nhập mặc định 'admin'. Hãy tạo tài khoản mới ở mục Tài khoản & Phân quyền!" };
    }

    if (newUsername !== user.username) {
       const existingUser = await prisma.adminUser.findUnique({ where: { username: newUsername } });
       if (existingUser) return { error: "Tên đăng nhập này đã được sử dụng" };
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { username: newUsername, passwordHash: hash }
    });

    return { success: true };
  } catch (err) {
    return { error: "Lỗi hệ thống khi cập nhật tài khoản" };
  }
}
