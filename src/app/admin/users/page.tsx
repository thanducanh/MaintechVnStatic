import { getSession } from "@/actions/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import UsersManagerClient from "./UsersManagerClient";

export const metadata = {
  title: "Tài khoản & Phân quyền | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const isSuperAdmin =
    session.user?.username === "admin" || session.user?.role === "SUPER_ADMIN";
  if (!isSuperAdmin) redirect("/admin");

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

  const serialized = users.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  }));

  return <UsersManagerClient initialUsers={serialized} />;
}
