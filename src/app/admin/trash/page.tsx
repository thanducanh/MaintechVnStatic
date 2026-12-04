import { getSession } from "@/actions/auth";
import { cleanupTrash } from "@/actions/contact";
import { prisma } from "@/lib/prisma";
import { cleanupExpiredErpTrash, ERP_TRASH_CATEGORY } from "@/lib/erp-trash";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { MessageRow } from "../MessageRow";
import ErpTrashClient, { ErpTrashItemDTO } from "./ErpTrashClient";

export const dynamic = "force-dynamic";

export default async function TrashPage(props: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const searchParams = props.searchParams ? await props.searchParams : {};
  const rawTab = String(searchParams.tab || "").toUpperCase();
  const initialFilter: "ALL" | "DOCUMENT" | "FINANCE" | "CRM_CONTRACT" =
    rawTab === "DOCUMENT" || rawTab === "FINANCE" || rawTab === "CRM_CONTRACT" ? rawTab : "ALL";
  const backHref =
    rawTab === "FINANCE"
      ? "/admin/finance"
      : rawTab === "DOCUMENT"
      ? "/admin/documents"
      : rawTab === "CRM_CONTRACT"
      ? "/admin/crm"
      : "/admin/messages";
  const backLabel =
    rawTab === "FINANCE"
      ? "Quay lại Tài chính"
      : rawTab === "DOCUMENT"
      ? "Quay lại Giấy tờ & HĐ"
      : rawTab === "CRM_CONTRACT"
      ? "Quay lại Khách hàng & HĐ"
      : "Quay lại Tin nhắn";

  // Auto-purge items older than 30 days in Trash
  await Promise.all([cleanupTrash(), cleanupExpiredErpTrash()]);

  const [deletedMessages, erpTrashRaw] = await Promise.all([
    // @ts-ignore
    prisma.contactMessage.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
      take: 50,
    }),
    prisma.companyDocument.findMany({
      where: { category: ERP_TRASH_CATEGORY },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const erpTrashItems: ErpTrashItemDTO[] = erpTrashRaw.map((row) => {
    let meta: any = {};
    try {
      meta = JSON.parse(row.notes || "{}");
    } catch {}
    const entityType =
      meta.entityType === "FINANCE" || meta.entityType === "CRM_CONTRACT"
        ? meta.entityType
        : "DOCUMENT";
    return {
      id: row.id,
      entityType,
      title: row.title,
      summary: String(meta.summary || ""),
      deletedBy: String(meta.deletedBy || row.createdBy || "admin"),
      deletedAt: String(meta.deletedAt || row.createdAt.toISOString()),
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
        >
          <ArrowLeft size={14} /> {backLabel}
        </Link>
      </div>

      <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl flex items-start gap-3">
        <AlertCircle className="shrink-0 mt-0.5" size={18} />
        <p className="text-xs sm:text-sm">
          Mọi <strong>Hợp đồng, Giấy tờ, Phiếu Thu – Chi và Tin nhắn</strong> đã xóa sẽ được giữ trong Thùng rác{" "}
          <strong>30 ngày</strong> để bạn có thể xem và khôi phục lại. Sau 30 ngày không tương tác, hệ thống sẽ tự động xóa vĩnh viễn.
        </p>
      </div>

      {/* Unified ERP Trash: Contracts, Documents & Finance */}
      <ErpTrashClient initialItems={erpTrashItems} initialFilter={initialFilter} />

      {/* Deleted Contact Messages */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        <div className="border-b px-5 py-3.5 bg-white">
          <h2 className="text-sm sm:text-base font-bold text-slate-800">
            Tin nhắn liên hệ đã xóa ({deletedMessages.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Khách hàng</th>
                <th className="px-5 py-3 font-semibold">SĐT / Email</th>
                <th className="px-5 py-3 font-semibold">Nội dung</th>
                <th className="px-5 py-3 font-semibold">Ngày xóa</th>
                <th className="px-5 py-3 font-semibold w-24 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {deletedMessages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                    Không có tin nhắn nào trong thùng rác
                  </td>
                </tr>
              ) : (
                deletedMessages.map((msg: any) => (
                  <MessageRow key={msg.id} msg={msg} isTrash={true} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
