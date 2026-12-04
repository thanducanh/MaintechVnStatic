// 📍 File: src/lib/erp-db-state.ts
// Quản lý trạng thái DB nội bộ (LIVE / SHUTTING_DOWN / READ_ONLY) và xuất bản chụp tĩnh an toàn

import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";

export type DbMode = "LIVE" | "SHUTTING_DOWN" | "READ_ONLY";

interface ShutdownNoticeState {
  shuttingDown: boolean;
  message: string;
  announcedAt: string | null;
  announcedBy: string | null;
}

const globalForDbState = globalThis as unknown as {
  __maintechShutdownNotice?: ShutdownNoticeState;
};

function getShutdownState(): ShutdownNoticeState {
  if (!globalForDbState.__maintechShutdownNotice) {
    globalForDbState.__maintechShutdownNotice = {
      shuttingDown: false,
      message: "",
      announcedAt: null,
      announcedBy: null,
    };
  }
  return globalForDbState.__maintechShutdownNotice;
}

export function setShutdownNotice(
  shuttingDown: boolean,
  actor: string,
  customMessage?: string
) {
  globalForDbState.__maintechShutdownNotice = {
    shuttingDown,
    message: shuttingDown
      ? customMessage?.trim() ||
        "Máy chủ DB nội bộ chuẩn bị tắt. Vui lòng lưu công việc đang làm — sau khi tắt, ERP sẽ chuyển sang chế độ CHỈ XEM (Read-Only)."
      : "",
    announcedAt: shuttingDown ? new Date().toISOString() : null,
    announcedBy: shuttingDown ? actor : null,
  };
  return globalForDbState.__maintechShutdownNotice;
}

export async function checkDbHealth(): Promise<{
  online: boolean;
  mode: DbMode;
  readOnlyForced: boolean;
  shuttingDown: boolean;
  shutdownMessage: string;
  announcedAt: string | null;
  checkedAt: string;
}> {
  const checkedAt = new Date().toISOString();
  const readOnlyForced =
    process.env.ERP_READONLY === "true" || !process.env.DATABASE_URL;
  const notice = getShutdownState();

  if (readOnlyForced) {
    return {
      online: false,
      mode: "READ_ONLY",
      readOnlyForced: true,
      shuttingDown: false,
      shutdownMessage: "",
      announcedAt: null,
      checkedAt,
    };
  }

  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("DB_PING_TIMEOUT")), 2000)
      ),
    ]);

    return {
      online: true,
      mode: notice.shuttingDown ? "SHUTTING_DOWN" : "LIVE",
      readOnlyForced: false,
      shuttingDown: notice.shuttingDown,
      shutdownMessage: notice.message,
      announcedAt: notice.announcedAt,
      checkedAt,
    };
  } catch {
    return {
      online: false,
      mode: "READ_ONLY",
      readOnlyForced: false,
      shuttingDown: false,
      shutdownMessage: "",
      announcedAt: null,
      checkedAt,
    };
  }
}

export async function exportReadOnlySnapshot(): Promise<{
  exportedAt: string;
  counts: {
    customers: number;
    contracts: number;
    finances: number;
    documents: number;
    staff: number;
  };
}> {
  const [customers, contracts, finances, documents, staff] = await Promise.all([
    prisma.customer.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.contract.findMany({
      include: { customer: { select: { id: true, companyName: true, code: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.financeRecord.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.companyDocument.findMany({
      where: { category: { notIn: ["THUNG_RAC_ERP"] } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.staff.findMany({
      include: { certificates: true },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    }),
  ]);

  const exportedAt = new Date().toISOString();
  const payload = {
    exportedAt,
    mode: "READ_ONLY_SNAPSHOT",
    customers,
    contracts,
    finances,
    documents,
    staff,
  };

  try {
    const outPath = path.join(process.cwd(), "src", "data", "erp-readonly-snapshot.json");
    await fs.writeFile(outPath, JSON.stringify(payload, null, 2), "utf8");
  } catch (err) {
    console.warn("Could not write static snapshot file (read-only filesystem):", err);
  }

  return {
    exportedAt,
    counts: {
      customers: customers.length,
      contracts: contracts.length,
      finances: finances.length,
      documents: documents.length,
      staff: staff.length,
    },
  };
}
