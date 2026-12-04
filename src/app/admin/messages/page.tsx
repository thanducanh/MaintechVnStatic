import { getSession } from "@/actions/auth";
import { cleanupTrash } from "@/actions/contact";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Mail, Clock, CheckCircle2, Trash2 } from "lucide-react";
import Link from "next/link";
import { MessageRow } from "../MessageRow";
import { NotificationBell } from "../NotificationBell";

export const metadata = {
  title: "Tin nhắn liên hệ | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage(props: {
  searchParams?: Promise<{ filter?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const searchParams = props.searchParams ? await props.searchParams : {};
  const filter = searchParams.filter || "all";

  await cleanupTrash();

  const messageWhere: any = { deletedAt: null };
  if (filter === "pending") {
    messageWhere.status = { not: "Đã xử lý" };
  } else if (filter === "resolved") {
    messageWhere.status = "Đã xử lý";
  }

  const [allCount, pendingCount, resolvedCount, recentMessages, pendingMessages] = await Promise.all([
    prisma.contactMessage.count({ where: { deletedAt: null } }),
    prisma.contactMessage.count({ where: { deletedAt: null, status: { not: "Đã xử lý" } } }),
    prisma.contactMessage.count({ where: { deletedAt: null, status: "Đã xử lý" } }),
    prisma.contactMessage.findMany({
      where: messageWhere,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.contactMessage.findMany({
      where: { deletedAt: null, status: { not: "Đã xử lý" } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-4">
      {/* Compact Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Mail size={18} />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Tổng tin nhắn</div>
            <div className="text-xl font-bold text-slate-900">{allCount}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Clock size={18} />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Chờ xử lý</div>
            <div className="text-xl font-bold text-amber-600">{pendingCount}</div>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Đã xử lý</div>
            <div className="text-xl font-bold text-emerald-600">{resolvedCount}</div>
          </div>
        </div>
      </div>

      {/* Messages Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        <div className="border-b px-5 py-3.5 flex flex-wrap justify-between items-center gap-3 bg-white">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-bold text-slate-800">Hộp thư liên hệ &amp; báo giá</h2>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <Link
                href="/admin/messages?filter=all"
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === "all" ? "bg-white shadow-2xs text-blue-600" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Tất cả
              </Link>
              <Link
                href="/admin/messages?filter=pending"
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === "pending" ? "bg-white shadow-2xs text-amber-600" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Chờ xử lý
              </Link>
              <Link
                href="/admin/messages?filter=resolved"
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === "resolved" ? "bg-white shadow-2xs text-green-600" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Đã xử lý
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell messages={pendingMessages} />
            <Link
              href="/admin/trash"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-600 transition-colors bg-slate-100 px-3 py-1.5 rounded-lg"
            >
              <Trash2 size={14} /> Thùng rác
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Khách hàng</th>
                <th className="px-5 py-3 font-semibold">SĐT / Email</th>
                <th className="px-5 py-3 font-semibold">Nội dung</th>
                <th className="px-5 py-3 font-semibold">Thời gian</th>
                <th className="px-5 py-3 font-semibold w-16 text-center">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recentMessages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    Chưa có tin nhắn nào
                  </td>
                </tr>
              ) : (
                recentMessages.map((msg: any) => <MessageRow key={msg.id} msg={msg} />)
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
