import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";

export interface AdminAlertItem {
  id: string;
  category: "maintenance" | "contract" | "finance" | "certificate" | "document" | "message";
  severity: "danger" | "warning" | "info";
  title: string;
  subtitle: string;
  href: string;
}

function daysUntil(d: Date): number {
  return Math.ceil((d.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}

function formatVnd(n: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(n)) + " đ";
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const in45Days = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const u = (session as any)?.user;
    const isApprover = u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";

    const [
      pendingMessages,
      maintenanceContracts,
      expiringContracts,
      dueFinance,
      expiringCerts,
      expiringDocs,
      pendingFinanceApprovals,
      pendingDocApprovals,
    ] = await Promise.all([
      prisma.contactMessage.count({
        where: { deletedAt: null, status: { not: "Đã xử lý" } },
      }),
      prisma.contract.findMany({
        where: {
          status: { notIn: ["Đã hoàn thành", "Tạm dừng"] },
          nextMaintenanceDate: { lte: in14Days },
        },
        include: { customer: { select: { companyName: true } } },
        orderBy: { nextMaintenanceDate: "asc" },
        take: 10,
      }),
      prisma.contract.findMany({
        where: {
          status: { notIn: ["Đã hoàn thành", "Tạm dừng"] },
          endDate: { lte: in45Days },
        },
        include: { customer: { select: { companyName: true } } },
        orderBy: { endDate: "asc" },
        take: 10,
      }),
      prisma.financeRecord.findMany({
        where: {
          status: { not: "Đã thanh toán" },
          dueDate: { lte: in7Days },
        },
        orderBy: { dueDate: "asc" },
        take: 10,
      }),
      prisma.staffCertificate.findMany({
        where: {
          expiresAt: { lte: in60Days },
        },
        include: { staff: { select: { fullName: true } } },
        orderBy: { expiresAt: "asc" },
        take: 10,
      }),
      prisma.companyDocument.findMany({
        where: {
          status: { not: "Hết hiệu lực" },
          expiresAt: { lte: in60Days },
        },
        orderBy: { expiresAt: "asc" },
        take: 10,
      }),
      isApprover
        ? prisma.financeRecord.findMany({
            where: { approvalStatus: "Chờ duyệt" },
            select: { id: true, code: true, title: true, type: true, amountVnd: true, createdBy: true, createdAt: true },
            orderBy: { createdAt: "desc" },
            take: 10,
          })
        : Promise.resolve([]),
      isApprover
        ? prisma.companyDocument.findMany({
            where: {
              category: { notIn: ["Biểu mẫu chuẩn", "Cấu hình hệ thống", "THUNG_RAC_ERP"] },
              OR: [{ approvalStatus: "Chờ duyệt" }, { status: "Chờ ký" }],
            },
            select: { id: true, code: true, title: true, status: true, approvalStatus: true, partyName: true, createdBy: true, createdAt: true },
            orderBy: { updatedAt: "desc" },
            take: 10,
          })
        : Promise.resolve([]),
    ]);

    const items: AdminAlertItem[] = [];

    // 0. Pending Executive Approvals
    if (pendingFinanceApprovals.length > 0) {
      items.push({
        id: "approve-finance",
        category: "finance",
        severity: "danger",
        title: `${pendingFinanceApprovals.length} phiếu Tài chính đang chờ Giám đốc phê duyệt`,
        subtitle: "Bấm để mở Trình ký & Phê duyệt ngay",
        href: "/admin/approvals",
      });
    }
    if (pendingDocApprovals.length > 0) {
      items.push({
        id: "approve-docs",
        category: "document",
        severity: "danger",
        title: `${pendingDocApprovals.length} hợp đồng / hồ sơ đang chờ Giám đốc đọc & ký duyệt`,
        subtitle: "Bấm để đọc nội dung và ký điện tử",
        href: "/admin/approvals",
      });
    }

    // 1. Maintenance due
    for (const ct of maintenanceContracts) {
      if (!ct.nextMaintenanceDate) continue;
      const days = daysUntil(ct.nextMaintenanceDate);
      items.push({
        id: `maint-${ct.id}`,
        category: "maintenance",
        severity: days < 0 ? "danger" : "warning",
        title: `Bảo trì: ${ct.title}`,
        subtitle: `${ct.customer?.companyName || "Khách hàng"} • ${
          days < 0 ? `Quá hạn ${Math.abs(days)} ngày` : days === 0 ? "Hôm nay" : `Còn ${days} ngày`
        }`,
        href: "/admin/crm",
      });
    }

    // 2. Contract expiring
    for (const ct of expiringContracts) {
      if (!ct.endDate) continue;
      const days = daysUntil(ct.endDate);
      items.push({
        id: `contract-${ct.id}`,
        category: "contract",
        severity: days < 0 ? "danger" : "warning",
        title: `Hạn HĐ: ${ct.title}`,
        subtitle: `${ct.customer?.companyName || "Khách hàng"} • ${
          days < 0 ? `Đã hết hạn ${Math.abs(days)} ngày` : `Còn ${days} ngày để gia hạn`
        }`,
        href: "/admin/crm",
      });
    }

    // 3. Finance / Receivables due
    for (const f of dueFinance) {
      if (!f.dueDate) continue;
      const days = daysUntil(f.dueDate);
      items.push({
        id: `fin-${f.id}`,
        category: "finance",
        severity: days < 0 ? "danger" : "warning",
        title: `${f.type === "THU" ? "Công nợ" : "Khoản chi"}: ${f.title}`,
        subtitle: `${formatVnd(f.amountVnd)} • ${
          days < 0 ? `Quá hạn ${Math.abs(days)} ngày` : days === 0 ? "Đến hạn hôm nay" : `Đến hạn sau ${days} ngày`
        }`,
        href: "/admin/finance",
      });
    }

    // 4. Staff certificates expiring
    for (const cert of expiringCerts) {
      if (!cert.expiresAt) continue;
      const days = daysUntil(cert.expiresAt);
      items.push({
        id: `cert-${cert.id}`,
        category: "certificate",
        severity: days < 0 ? "danger" : "warning",
        title: `Chứng chỉ: ${cert.name}`,
        subtitle: `${cert.staff?.fullName || "Nhân sự"} • ${
          days < 0 ? `Đã hết hạn ${Math.abs(days)} ngày` : `Còn ${days} ngày`
        }`,
        href: "/admin/staff",
      });
    }

    // 4b. Company documents expiring
    for (const doc of expiringDocs) {
      if (!doc.expiresAt) continue;
      const days = daysUntil(doc.expiresAt);
      const feeText = (doc.feeVnd || 0) > 0 ? ` • Phí gia hạn: ${formatVnd(doc.feeVnd)}` : "";
      items.push({
        id: `doc-${doc.id}`,
        category: "document",
        severity: days < 0 ? "danger" : "warning",
        title: `Gia hạn: ${doc.title}`,
        subtitle: `${doc.category} • ${
          days < 0 ? `Đã quá hạn ${Math.abs(days)} ngày` : `Còn ${days} ngày`
        }${feeText}`,
        href: "/admin/documents",
      });
    }

    // 5. Pending contact messages
    if (pendingMessages > 0) {
      items.push({
        id: "msg-pending",
        category: "message",
        severity: "info",
        title: `${pendingMessages} tin nhắn khách hàng chờ xử lý`,
        subtitle: "Bấm để xem và phản hồi khách hàng ngay",
        href: "/admin/messages?filter=pending",
      });
    }

    // Sort: danger -> warning -> info
    const weight = { danger: 0, warning: 1, info: 2 };
    items.sort((a, b) => weight[a.severity] - weight[b.severity]);

    const urgentCount = items.filter((i) => i.severity === "danger").length;

    const executivePendingItems = [
      ...pendingDocApprovals.map((d) => ({
        id: `doc-${d.id}`,
        kind: "Hợp đồng / Giấy tờ",
        title: d.title,
        meta: `${d.code || "—"} • ${d.status} • Trình bởi @${d.createdBy || "admin"}`,
      })),
      ...pendingFinanceApprovals.map((f) => ({
        id: `fin-${f.id}`,
        kind: f.type === "THU" ? "Phiếu THU" : "Phiếu CHI",
        title: f.title,
        meta: `${new Intl.NumberFormat("vi-VN").format(Math.round(f.amountVnd))} đ • Tạo bởi @${f.createdBy || "admin"}`,
      })),
    ];

    return NextResponse.json({
      success: true,
      totalCount: items.length,
      urgentCount,
      items,
      executivePending: {
        totalCount: pendingDocApprovals.length + pendingFinanceApprovals.length,
        docsCount: pendingDocApprovals.length,
        financeCount: pendingFinanceApprovals.length,
        items: executivePendingItems.slice(0, 6),
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/alerts error:", err);
    return NextResponse.json({ error: "Failed to load alerts" }, { status: 500 });
  }
}
