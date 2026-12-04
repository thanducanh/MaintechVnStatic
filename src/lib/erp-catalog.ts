// 📍 File: src/lib/erp-catalog.ts
// Kho Kỹ thuật & Danh mục Linh kiện / Dịch vụ nội bộ ERP (lưu trong CompanyDocument SYSTEM-TECH-CATALOG, zero-migration)

import { prisma } from "@/lib/prisma";
import { technicalCatalog, type TechnicalGroupId } from "@/data/technical-catalog";

export const SYSTEM_TECH_CATALOG_CODE = "SYSTEM-TECH-CATALOG";

export interface ErpCatalogItem {
    id: string;
    group: TechnicalGroupId;
    equipmentName: string;
    subsystemName: string;
    brands: string[];
    serviceTypes: string[];
    oemPartCode: string;
    supplier: string;
    leadTime: string;
    unit: string;
    refPriceVnd: number;
    laborNorm: string;
    checklist: string[];
    internalNotes: string;
    showOnWeb: boolean;
    updatedAt: string;
    updatedBy: string;
}

export function buildDefaultErpCatalog(): ErpCatalogItem[] {
    const now = new Date().toISOString();
    const list: ErpCatalogItem[] = [];
    for (const grp of technicalCatalog) {
        for (const eq of grp.equipments) {
            for (const sub of eq.subsystems) {
                list.push({
                    id: `${eq.id}__${sub.id}`,
                    group: grp.id,
                    equipmentName: eq.name_vi,
                    subsystemName: sub.name_vi,
                    brands: eq.brands,
                    serviceTypes: sub.serviceTypes_vi,
                    oemPartCode: "",
                    supplier: "OEM / Đại lý chính hãng",
                    leadTime: "Khảo sát / 7–14 ngày",
                    unit: "Gói / Hạng mục",
                    refPriceVnd: 0,
                    laborNorm: "2 kỹ sư / đợt",
                    checklist: sub.items_vi,
                    internalNotes: eq.shortDesc_vi,
                    showOnWeb: true,
                    updatedAt: now,
                    updatedBy: "system",
                });
            }
        }
    }
    return list;
}

export async function getErpCatalog(): Promise<ErpCatalogItem[]> {
    const doc = await prisma.companyDocument.findUnique({
        where: { code: SYSTEM_TECH_CATALOG_CODE },
        select: { contentHtml: true },
    });

    if (doc?.contentHtml) {
        try {
            const parsed = JSON.parse(doc.contentHtml);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed as ErpCatalogItem[];
            }
        } catch {
            // fallback to default seed
        }
    }

    const defaults = buildDefaultErpCatalog();
    await saveErpCatalog(defaults, "system").catch(() => {});
    return defaults;
}

export async function saveErpCatalog(items: ErpCatalogItem[], actor: string) {
    const payload = JSON.stringify(items);
    await prisma.companyDocument.upsert({
        where: { code: SYSTEM_TECH_CATALOG_CODE },
        update: {
            contentHtml: payload,
            updatedBy: actor,
            notes: `Tổng ${items.length} hạng mục kỹ thuật & linh kiện OEM`,
        },
        create: {
            code: SYSTEM_TECH_CATALOG_CODE,
            title: "Cấu hình Kho Kỹ thuật & Danh mục Linh kiện ERP",
            category: "Cấu hình hệ thống",
            status: "Đang áp dụng",
            contentHtml: payload,
            notes: `Tổng ${items.length} hạng mục kỹ thuật & linh kiện OEM`,
            updatedBy: actor,
        },
    });
}
