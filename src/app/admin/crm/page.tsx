import { getSession } from "@/actions/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import CrmManagerClient from "./CrmManagerClient";

export const metadata = {
  title: "Khách hàng & Hợp đồng bảo trì | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminCrmPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const [customers, contracts, staffList] = await Promise.all([
    prisma.customer.findMany({
      include: { _count: { select: { contracts: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.contract.findMany({
      include: {
        customer: { select: { id: true, companyName: true, code: true } },
      },
      orderBy: [{ nextMaintenanceDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.staff.findMany({
      where: { status: "Đang làm việc" },
      select: { id: true, fullName: true, roleVi: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  const serializedCustomers = customers.map((c) => ({
    ...c,
    contractCount: c._count.contracts,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));

  const serializedContracts = contracts.map((ct) => ({
    ...ct,
    startDate: ct.startDate ? ct.startDate.toISOString() : null,
    endDate: ct.endDate ? ct.endDate.toISOString() : null,
    nextMaintenanceDate: ct.nextMaintenanceDate ? ct.nextMaintenanceDate.toISOString() : null,
    createdAt: ct.createdAt.toISOString(),
    updatedAt: ct.updatedAt.toISOString(),
  }));

  return (
    <CrmManagerClient
      initialCustomers={serializedCustomers}
      initialContracts={serializedContracts}
      staffOptions={staffList}
    />
  );
}
