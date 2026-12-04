// 📍 File: src/app/admin/catalog/page.tsx
import { getSession } from "@/actions/auth";
import { redirect } from "next/navigation";
import { getErpCatalog } from "@/lib/erp-catalog";
import CatalogManagerClient from "./CatalogManagerClient";

export const metadata = {
    title: "Kho Kỹ thuật & Danh mục Linh kiện | Maintech ERP",
};

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
    const session = await getSession();
    if (!session) redirect("/admin/login");

    const items = await getErpCatalog();
    return <CatalogManagerClient initialItems={items} />;
}
