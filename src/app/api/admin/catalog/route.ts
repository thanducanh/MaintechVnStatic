// 📍 File: src/app/api/admin/catalog/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/actions/auth";
import {
    getErpCatalog,
    saveErpCatalog,
    type ErpCatalogItem,
} from "@/lib/erp-catalog";
import type { TechnicalGroupId } from "@/data/technical-catalog";

export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
        }
        const items = await getErpCatalog();
        return NextResponse.json({ items });
    } catch (error) {
        console.error("GET /api/admin/catalog error:", error);
        return NextResponse.json({ error: "Không thể tải Kho Kỹ thuật!" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
        }

        const body = await req.json();
        const actor = String((session as any)?.user?.username || "admin");
        const equipmentName = String(body.equipmentName || "").trim();
        const subsystemName = String(body.subsystemName || "").trim();

        if (!equipmentName || !subsystemName) {
            return NextResponse.json(
                { error: "Vui lòng nhập Tên dòng thiết bị và Tên cụm linh kiện / hạng mục!" },
                { status: 400 }
            );
        }

        const validGroups: TechnicalGroupId[] = ["PORT", "FB", "LIFTING"];
        const group: TechnicalGroupId = validGroups.includes(body.group) ? body.group : "PORT";

        const parseList = (val: any): string[] => {
            if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
            if (typeof val === "string") {
                return val
                    .split(/[\n,;]+/)
                    .map((x) => x.trim())
                    .filter(Boolean);
            }
            return [];
        };

        const parseLines = (val: any): string[] => {
            if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
            if (typeof val === "string") {
                return val
                    .split("\n")
                    .map((x) => x.trim())
                    .filter(Boolean);
            }
            return [];
        };

        const current = await getErpCatalog();
        const id =
            typeof body.id === "string" && body.id.trim()
                ? body.id.trim()
                : `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        const nextItem: ErpCatalogItem = {
            id,
            group,
            equipmentName,
            subsystemName,
            brands: parseList(body.brands),
            serviceTypes: parseList(body.serviceTypes),
            oemPartCode: String(body.oemPartCode || "").trim(),
            supplier: String(body.supplier || "").trim(),
            leadTime: String(body.leadTime || "").trim(),
            unit: String(body.unit || "Gói / Hạng mục").trim(),
            refPriceVnd: Math.max(0, Number(String(body.refPriceVnd || 0).replace(/[^\d]/g, "")) || 0),
            laborNorm: String(body.laborNorm || "").trim(),
            checklist: parseLines(body.checklist),
            internalNotes: String(body.internalNotes || "").trim(),
            showOnWeb: body.showOnWeb !== false,
            updatedAt: new Date().toISOString(),
            updatedBy: actor,
        };

        const existingIndex = current.findIndex((x) => x.id === id);
        const updated =
            existingIndex >= 0
                ? current.map((x, idx) => (idx === existingIndex ? nextItem : x))
                : [nextItem, ...current];

        await saveErpCatalog(updated, actor);
        return NextResponse.json({ item: nextItem, items: updated });
    } catch (error) {
        console.error("POST /api/admin/catalog error:", error);
        return NextResponse.json({ error: "Không thể lưu hạng mục kỹ thuật!" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");
        if (!id) {
            return NextResponse.json({ error: "Thiếu mã hạng mục cần xóa!" }, { status: 400 });
        }

        const actor = String((session as any)?.user?.username || "admin");
        const current = await getErpCatalog();
        const updated = current.filter((x) => x.id !== id);
        await saveErpCatalog(updated, actor);

        return NextResponse.json({ success: true, items: updated });
    } catch (error) {
        console.error("DELETE /api/admin/catalog error:", error);
        return NextResponse.json({ error: "Không thể xóa hạng mục kỹ thuật!" }, { status: 500 });
    }
}
