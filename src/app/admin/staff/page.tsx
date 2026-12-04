import { getSession } from "@/actions/auth";
import { getAllStaff } from "@/actions/staff";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import StaffManagerClient from "./StaffManagerClient";

export const metadata = {
  title: "Quản lý Nhân sự | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const [staffList, staffDocs] = await Promise.all([
    getAllStaff(),
    prisma.companyDocument.findMany({
      where: { category: { notIn: ["Biểu mẫu chuẩn", "Cấu hình hệ thống", "THUNG_RAC_ERP"] } },
      select: {
        id: true,
        code: true,
        title: true,
        category: true,
        status: true,
        partyName: true,
        signedDate: true,
        expiresAt: true,
        feeVnd: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const serializedDocs = staffDocs.map((d) => ({
    ...d,
    signedDate: d.signedDate ? d.signedDate.toISOString() : null,
    expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
  }));

  return <StaffManagerClient initialStaff={staffList} initialStaffDocs={serializedDocs} />;
}
