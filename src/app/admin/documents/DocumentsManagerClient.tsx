"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  FileText,
  FileSignature,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Pencil,
  Trash2,
  Printer,
  Download,
  Eye,
  X,
  Loader2,
  ExternalLink,
  Paperclip,
  RefreshCw,
  Link2,
  Landmark,
  Banknote,
  CreditCard,
  Smartphone,
  Settings,
  Zap,
} from "lucide-react";

export interface MaintechProfileDTO {
  companyName: string;
  address: string;
  taxCode: string;
  phone: string;
  email: string;
  representative: string;
  repTitle: string;
  bankAccount: string;
  bankName: string;
}

const DEFAULT_MAINTECH_PROFILE: MaintechProfileDTO = {
  companyName: "CÔNG TY TNHH MAINTECH VIETNAM",
  address: "25V/5 Đường Bình Hòa 22, Phường Bình Hòa, TP. Thuận An, Tỉnh Bình Dương",
  taxCode: "3702888448",
  phone: "+84 918 458 399",
  email: "maintechvietnam@gmail.com",
  representative: "Ông Nguyễn Đình Thanh",
  repTitle: "Tổng Giám đốc",
  bankAccount: "",
  bankName: "",
};

export interface RelatedFinanceDTO {
  id: number;
  code: string | null;
  title: string;
  amountVnd: number;
  status: string;
  recordDate: string;
  dueDate: string | null;
  notes: string | null;
}

export interface RenewalHistoryEntry {
  at: string;
  fromDate: string | null;
  toDate: string;
  feeVnd: number;
  paymentMethod?: string;
  by?: string;
  note?: string;
  financeCode?: string | null;
}

export type FeeCycleType = "1 lần (Cố định)" | "Hàng tháng" | "Hàng quý" | "Hàng năm";

export interface FeeBreakdownItem {
  id: string;
  label: string;
  cycle: FeeCycleType;
  amountVnd: number;
}

export interface AttachedFile {
  url: string;
  name: string;
}

export interface CompanyDocumentDTO {
  id: number;
  code: string | null;
  title: string;
  category: string;
  status: string;
  partyName: string | null;
  signedDate: string | null;
  expiresAt: string | null;
  feeVnd?: number;
  contentHtml: string | null;
  fileUrls: string | null;
  notes: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
  approvalStatus?: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CustomerLite {
  id: number;
  companyName: string;
  taxCode: string | null;
  address: string | null;
  contactPerson: string | null;
  phone: string | null;
}

interface StaffLite {
  id: number;
  fullName: string;
  roleVi: string;
  department: string;
  phone: string | null;
  email: string | null;
}

const CATEGORIES = [
  "Hợp đồng kinh doanh",
  "Hợp đồng lao động",
  "Hồ sơ Pháp lý & Tên miền",
  "Pháp lý công ty",
  "Biên bản & Hóa đơn",
  "Biểu mẫu chuẩn",
];

const STATUSES = ["Đang áp dụng", "Bản nháp", "Chờ ký", "Đã ký bản gốc", "Hết hiệu lực"];

function getTemplateUsageInfo(dateStr: string) {
  const created = new Date(dateStr).getTime();
  if (Number.isNaN(created)) return { label: "Mới ban hành", needsReview: false };
  const diffDays = Math.max(0, Math.floor((Date.now() - created) / (24 * 60 * 60 * 1000)));
  if (diffDays === 0) return { label: "Ban hành hôm nay", needsReview: false };
  if (diffDays < 30) return { label: `Đã dùng ${diffDays} ngày`, needsReview: false };
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return { label: `Đã dùng ${months} tháng`, needsReview: false };
  }
  const years = Math.floor(diffDays / 365);
  const remMonths = Math.floor((diffDays % 365) / 30);
  return {
    label: `Đã dùng ${years} năm${remMonths > 0 ? ` ${remMonths} tháng` : ""} — Nên rà soát`,
    needsReview: true,
  };
}

function parseFiles(fileUrls: string | null): AttachedFile[] {
  if (!fileUrls) return [];
  try {
    const parsed = JSON.parse(fileUrls);
    if (Array.isArray(parsed)) {
      return parsed
        .map((f) => {
          if (typeof f === "string" && f.trim()) {
            const parts = f.split("/");
            return { url: f.trim(), name: decodeURIComponent(parts[parts.length - 1] || "Tài liệu đính kèm") };
          }
          if (f && f.url) return { url: String(f.url), name: String(f.name || "Tài liệu đính kèm") };
          return null;
        })
        .filter((f): f is AttachedFile => Boolean(f));
    }
  } catch {}
  return [];
}

function formatVnDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const iso = dateStr.slice(0, 10);
  const parts = iso.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return iso;
}

function formatVnd(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + " đ";
}

function formatVndInput(val: string | number | null | undefined): string {
  const digits = String(val ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function parseVndInput(val: string): string {
  return val.replace(/\D/g, "");
}

function formatVnDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return formatVnDate(dateStr);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return formatVnDate(dateStr);
  }
}

function getProxyFileUrl(url: string, download = false): string {
  if (!url) return "#";
  return `/api/admin/media/file?url=${encodeURIComponent(url)}${download ? "&download=1" : ""}`;
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const t = new Date(dateStr).getTime();
  if (Number.isNaN(t)) return null;
  return Math.ceil((t - Date.now()) / (24 * 60 * 60 * 1000));
}

function parseRenewalHistory(notes: string | null): RenewalHistoryEntry[] {
  if (!notes) return [];
  const m = notes.match(/\[RENEWAL_HISTORY:(\[[\s\S]*?\])\]/);
  if (!m) return [];
  try {
    const arr = JSON.parse(m[1]);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function stripRenewalHistory(notes: string | null): string {
  if (!notes) return "";
  return notes
    .replace(/\[RENEWAL_HISTORY:\[[\s\S]*?\]\]\s*/g, "")
    .replace(/\[FEE_ITEMS:\[[\s\S]*?\]\]\s*/g, "")
    .replace(/\[E_SIGN:\{[\s\S]*?\}\]\s*/g, "")
    .replace(/\[DONG_TIEN:\s*(THU|CHI)\]\s*/gi, "")
    .trim();
}

function parseFeeItems(notes: string | null): FeeBreakdownItem[] {
  if (!notes) return [];
  const m = notes.match(/\[FEE_ITEMS:(\[[\s\S]*?\])\]/);
  if (!m) return [];
  try {
    const arr = JSON.parse(m[1]);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function summarizeFeeItems(items: FeeBreakdownItem[]) {
  let oneTime = 0;
  let monthly = 0;
  let quarterly = 0;
  let yearly = 0;
  for (const it of items) {
    const amt = Number(it.amountVnd) || 0;
    if (it.cycle === "1 lần (Cố định)") oneTime += amt;
    else if (it.cycle === "Hàng tháng") monthly += amt;
    else if (it.cycle === "Hàng quý") quarterly += amt;
    else if (it.cycle === "Hàng năm") yearly += amt;
  }
  const firstYearTotal = oneTime + monthly * 12 + quarterly * 4 + yearly;
  return { oneTime, monthly, quarterly, yearly, firstYearTotal };
}

function extractDocCashflowType(notes: string | null): "THU" | "CHI" {
  if (notes && /\[DONG_TIEN:\s*THU\]/i.test(notes)) return "THU";
  return "CHI";
}

function addMonthsToDateIso(baseIso: string | null, months: number): string {
  const base = baseIso ? new Date(baseIso) : new Date();
  const d = Number.isNaN(base.getTime()) ? new Date() : base;
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function getRelatedBundle(
  doc: CompanyDocumentDTO,
  allRecordDocs: CompanyDocumentDTO[],
  relatedFinances: RelatedFinanceDTO[]
) {
  const renewals = parseRenewalHistory(doc.notes);
  const normParty = (doc.partyName || "").trim().toLowerCase();
  const docCode = (doc.code || "").trim();
  const basePrefix = docCode ? docCode.split("-").slice(0, 2).join("-").toLowerCase() : "";

  const relatedDocs = allRecordDocs.filter((other) => {
    if (other.id === doc.id) return false;
    const otherParty = (other.partyName || "").trim().toLowerCase();
    if (normParty && otherParty && normParty === otherParty) return true;
    const otherCode = (other.code || "").trim().toLowerCase();
    if (basePrefix && basePrefix.length >= 4 && otherCode.startsWith(basePrefix)) return true;
    return false;
  });

  const expectedBase = docCode || `DOC-${doc.id}`;
  const relatedFins = relatedFinances.filter((f) => {
    const fc = f.code || "";
    return (
      fc === `PHI-${expectedBase}` ||
      fc.startsWith(`GH-${expectedBase}`)
    );
  });

  return {
    renewals,
    relatedDocs,
    relatedFins,
    totalCount: renewals.length + relatedDocs.length + relatedFins.length,
  };
}

type TemplateKey = "amc" | "service" | "labor" | "nda" | "handover" | "decision";

function buildTemplate(
  templateKey: TemplateKey,
  party: { name?: string; taxCode?: string; address?: string; rep?: string; phone?: string; role?: string }
) {
  const today = new Date();
  const dateLine = `Ngày ${today.getDate()} tháng ${today.getMonth() + 1} năm ${today.getFullYear()}`;
  const partyName = party.name || "....................................................";
  const partyTax = party.taxCode || "....................";
  const partyAddr = party.address || "....................................................";
  const partyRep = party.rep || "................................";
  const partyPhone = party.phone || "....................";

  if (templateKey === "nda") {
    return `THỎA THUẬN BẢO MẬT THÔNG TIN & KHÔNG CẠNH TRANH (NDA)

Hôm nay, ${dateLine}, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (CÔNG TY): CÔNG TY TNHH MAINTECH VIETNAM
- Mã số thuế: 3702888448
- Địa chỉ: 25V/5 Đường Bình Hòa 22, P. Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc

BÊN B (NHÂN SỰ): ${partyName}
- Chức vụ / Phòng ban: ${party.role || "Kỹ sư kỹ thuật"}
- Số điện thoại: ${partyPhone}
- CCCD số: .................... Cấp ngày: .../.../......

Hai bên thống nhất ký kết Thỏa thuận bảo mật với các điều khoản sau:

Điều 1. Phạm vi thông tin bảo mật
- Toàn bộ danh sách khách hàng, bảng giá, hồ sơ thầu, bản vẽ kỹ thuật, tài liệu chẩn đoán PLC/thiết bị, quy trình bảo trì nội bộ và thông tin tài chính của Công ty TNHH Maintech Vietnam.

Điều 2. Nghĩa vụ bảo mật của Bên B
- Không được sao chép, tiết lộ hoặc chuyển giao bất kỳ thông tin bảo mật nào cho bên thứ ba trong suốt thời gian làm việc và tối thiểu 24 tháng sau khi chấm dứt hợp đồng lao động.
- Không lợi dụng thông tin khách hàng của Công ty để tự ý nhận việc riêng hoặc lôi kéo khách hàng/nhân sự của Công ty.

Điều 3. Bàn giao tài sản & Chế tài xử lý
- Khi nghỉ việc, Bên B có trách nhiệm bàn giao đầy đủ dụng cụ, tài liệu, tài khoản hệ thống và biên bản kỹ thuật. Mọi vi phạm gây thiệt hại phải bồi thường theo quy định pháp luật hiện hành.`;
  }

  if (templateKey === "handover") {
    return `BIÊN BẢN NGHIỆM THU & BÀN GIAO KỸ THUẬT

Hôm nay, ${dateLine}, tại hiện trường: ${partyAddr}, chúng tôi gồm:

BÊN A (KHÁCH HÀNG): ${partyName}
- Đại diện nghiệm thu: ${partyRep} — Điện thoại: ${partyPhone}

BÊN B (ĐƠN VỊ THỰC HIỆN): CÔNG TY TNHH MAINTECH VIETNAM
- Đại diện kỹ thuật: ....................................................
- Hotline hỗ trợ 24/7: +84 918 458 399

Hai bên tiến hành kiểm tra, nghiệm thu và bàn giao hạng mục kỹ thuật sau:

1. Thông tin thiết bị / Dây chuyền:
- Tên thiết bị & Model: ....................................................
- Số Serial / Vị trí: ....................................................
- Hợp đồng / Đơn hàng số: ....................................................

2. Nội dung công việc đã thực hiện:
- [ ] Kiểm tra tổng thể cơ khí, thủy lực, hệ thống điện & PLC
- [ ] Bảo dưỡng định kỳ / Thay thế phụ tùng theo danh mục đính kèm
- [ ] Chạy thử tải và kiểm tra an toàn vận hành

3. Kết quả nghiệm thu & Khuyến nghị kỹ thuật:
- Tình trạng thiết bị sau bàn giao: Hoạt động ổn định, đạt tiêu chuẩn an toàn.
- Khuyến nghị vật tư cần theo dõi/thay thế kỳ tới: ....................................................

Biên bản này là cơ sở để Bên B xuất hóa đơn VAT và Bên A thanh toán theo hợp đồng. Lập thành 02 bản có giá trị như nhau.`;
  }

  if (templateKey === "decision") {
    return `QUYẾT ĐỊNH BỔ NHIỆM / PHÂN CÔNG NHIỆM VỤ

CÔNG TY TNHH MAINTECH VIETNAM
Số: ...... /2026/QĐ-MTVN — Bình Dương, ${dateLine}

TỔNG GIÁM ĐỐC CÔNG TY TNHH MAINTECH VIETNAM

- Căn cứ Điều lệ tổ chức và hoạt động của Công ty TNHH Maintech Vietnam;
- Căn cứ yêu cầu tái cấu trúc, kiện toàn bộ máy nhân sự và năng lực thực tế của cán bộ nhân viên;

QUYẾT ĐỊNH:

Điều 1. Bổ nhiệm / Phân công Ông (Bà): ${partyName}
- Giữ chức vụ / Phụ trách: ${party.role || "........................................"}
- Thời gian áp dụng: Kể từ ngày .../.../2026.

Điều 2. Quyền hạn và trách nhiệm
- Chịu trách nhiệm trực tiếp trước Ban Giám đốc về tiến độ, chất lượng công việc và quy trình cập nhật dữ liệu trên hệ thống quản trị Maintech Admin của bộ phận phụ trách.
- Được hưởng mức lương, phụ cấp trách nhiệm và chế độ thưởng theo quy chế hiện hành của Công ty.

Điều 3. Hiệu lực thi hành
- Phòng Hành chính – Nhân sự, Phòng Kế toán và Ông (Bà) có tên tại Điều 1 chịu trách nhiệm thi hành Quyết định này.`;
  }

  if (templateKey === "labor") {
    return `HỢP ĐỒNG LAO ĐỘNG

Hôm nay, ${dateLine}, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (NGƯỜI SỬ DỤNG LAO ĐỘNG): CÔNG TY TNHH MAINTECH VIETNAM
- Mã số thuế: 3702888448
- Địa chỉ: 25V/5 Đường Bình Hòa 22, P. Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc
- Điện thoại: +84 918 458 399

BÊN B (NGƯỜI LAO ĐỘNG): ${partyName}
- Chức vụ / Vị trí: ${party.role || "Kỹ sư kỹ thuật"}
- Số điện thoại: ${partyPhone}
- CCCD số: .................... Cấp ngày: .../.../...... Tại: ....................

Hai bên thỏa thuận ký kết Hợp đồng lao động với các điều khoản sau:

Điều 1. Thời hạn và công việc hợp đồng
- Loại hợp đồng: Xác định thời hạn (12 tháng), từ ngày .../.../2026 đến ngày .../.../2027.
- Địa điểm làm việc: Trụ sở công ty và các cảng/nhà máy khách hàng theo điều động.
- Nhiệm vụ chính: Bảo trì, sửa chữa, lắp đặt thiết bị cảng biển, thiết bị nâng hạ và hệ thống công nghiệp theo phân công của Trưởng bộ phận.

Điều 2. Chế độ làm việc & An toàn lao động
- Thời gian làm việc: 48 giờ/tuần. Được trang bị đầy đủ bảo hộ lao động (PPE) và thẻ an toàn lao động theo quy định.

Điều 3. Tiền lương, thưởng và phúc lợi
- Mức lương cơ bản: .................... VNĐ/tháng.
- Phụ cấp công tác, trực sự cố ngoài giờ và thưởng nghiệm thu dự án theo quy chế công ty.
- Bảo hiểm xã hội, BHYT, BHTN được đóng đầy đủ theo quy định pháp luật hiện hành.

Điều 4. Điều khoản thi hành
- Hợp đồng được lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản.`;
  }

  if (templateKey === "service") {
    return `HỢP ĐỒNG DỊCH VỤ KỸ THUẬT & SỬA CHỮA THIẾT BỊ

Hôm nay, ${dateLine}, chúng tôi gồm:

BÊN A (BÊN THUÊ DỊCH VỤ): ${partyName}
- Mã số thuế: ${partyTax}
- Địa chỉ: ${partyAddr}
- Đại diện: ${partyRep} — Điện thoại: ${partyPhone}

BÊN B (BÊN CUNG CẤP DỊCH VỤ): CÔNG TY TNHH MAINTECH VIETNAM
- Mã số thuế: 3702888448
- Địa chỉ: 25V/5 Đường Bình Hòa 22, P. Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc
- Điện thoại: +84 918 458 399 — Email: maintechvietnam@gmail.com

Hai bên thống nhất ký kết hợp đồng với các điều khoản sau:

Điều 1. Phạm vi công việc
- Bên B thực hiện khảo sát, sửa chữa, lắp đặt / cung cấp phụ tùng thay thế cho hệ thống thiết bị của Bên A theo Bảng báo giá đính kèm.

Điều 2. Giá trị hợp đồng & Phương thức thanh toán
- Tổng giá trị hợp đồng (đã bao gồm VAT): .................... VNĐ.
- Đợt 1: Bên A tạm ứng 30% giá trị hợp đồng trong vòng 05 ngày làm việc kể từ ngày ký.
- Đợt 2: Bên A thanh toán 70% còn lại trong vòng 30 ngày kể từ ngày ký Biên bản nghiệm thu bàn giao và nhận đủ hóa đơn VAT hợp lệ.

Điều 3. Tiến độ & Bảo hành
- Thời gian thực hiện: ...... ngày kể từ ngày nhận tạm ứng và bàn giao mặt bằng thiết bị.
- Bảo hành kỹ thuật: 06 tháng đối với hạng mục sửa chữa và phụ tùng do Bên B cung cấp/thay thế.

Điều 4. An toàn lao động & Điều khoản chung
- Nhân sự Bên B tuân thủ 100% quy định an toàn tại cảng/nhà máy của Bên A.
- Hợp đồng lập thành 02 bản có giá trị pháp lý ngang nhau, mỗi bên giữ 01 bản.`;
  }

  // Default: AMC Maintenance Contract
  return `HỢP ĐỒNG BẢO TRÌ ĐỊNH KỲ THIẾT BỊ CÔNG NGHIỆP (AMC)

Hôm nay, ${dateLine}, chúng tôi gồm:

BÊN A (BÊN SỬ DỤNG DỊCH VỤ): ${partyName}
- Mã số thuế: ${partyTax}
- Địa chỉ: ${partyAddr}
- Đại diện: ${partyRep} — Điện thoại: ${partyPhone}

BÊN B (NHÀ THẦU BẢO TRÌ): CÔNG TY TNHH MAINTECH VIETNAM
- Mã số thuế: 3702888448
- Địa chỉ: 25V/5 Đường Bình Hòa 22, P. Bình Hòa, TP. Thuận An, Tỉnh Bình Dương
- Đại diện: Ông Nguyễn Đình Thanh — Chức vụ: Tổng Giám đốc
- Điện thoại: +84 918 458 399 — Email: maintechvietnam@gmail.com

Hai bên đồng ý ký kết Hợp đồng Bảo trì Định kỳ (AMC) với các điều khoản sau:

Điều 1. Nội dung & Chu kỳ bảo trì
- Bên B chịu trách nhiệm kiểm tra, bảo dưỡng phòng ngừa (Preventive Maintenance) định kỳ Hàng quý / Hàng tháng cho danh mục thiết bị cảng, cầu trục / dây chuyền của Bên A.
- Sau mỗi đợt bảo trì, Bên B bàn giao Biên bản kiểm tra kỹ thuật (kèm hình ảnh và khuyến nghị thay thế linh kiện hao mòn).

Điều 2. Cam kết thời gian phản hồi (SLA)
- Hỗ trợ chẩn đoán kỹ thuật từ xa: trong vòng 02 giờ kể từ khi nhận thông báo sự cố.
- Cử kỹ sư có mặt tại hiện trường: trong vòng 24 giờ đối với sự cố khẩn cấp.

Điều 3. Phí dịch vụ & Thanh toán
- Phí bảo trì định kỳ: .................... VNĐ / Quý (hoặc Năm), chưa/đã bao gồm VAT.
- Thanh toán bằng chuyển khoản trong vòng 30 ngày sau mỗi kỳ nghiệm thu và xuất hóa đơn VAT.

Điều 4. Thời hạn hợp đồng
- Hợp đồng có hiệu lực 12 tháng kể từ ngày ký và tự động trao đổi gia hạn trước 30 ngày khi hết hạn.
- Hợp đồng lập thành 02 bản có giá trị pháp lý như nhau, mỗi bên giữ 01 bản.`;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildFormalDocumentHtml(
  doc: { title: string; code?: string | null; contentHtml: string; notes?: string | null },
  forWord = false
) {
  let eSign: { signerName?: string; signerTitle?: string; signedAt?: string; signatureDataUrl?: string } | null = null;
  if (doc.notes) {
    const sm = doc.notes.match(/\[E_SIGN:(\{[\s\S]*?\})\]/);
    if (sm) {
      try {
        eSign = JSON.parse(sm[1]);
      } catch {}
    }
  }
  const rawLines = (doc.contentHtml || "").replace(/\r\n/g, "\n").split("\n");

  // Strip duplicate Quốc hiệu / Tiêu ngữ at the very top if already included in text
  let startIdx = 0;
  while (startIdx < rawLines.length) {
    const t = rawLines[startIdx].trim();
    if (
      !t ||
      /^CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM$/i.test(t) ||
      /^Độc lập\s*[–-]\s*Tự do\s*[–-]\s*Hạnh phúc$/i.test(t) ||
      /^[-_=]{4,}$/.test(t)
    ) {
      startIdx++;
      continue;
    }
    break;
  }

  // Detect if the text ends with a manual signature block so we don't duplicate signatures
  let endIdx = rawLines.length;
  let customSigA = { title: "ĐẠI DIỆN BÊN A", sub: "(Ký, ghi rõ họ tên và đóng dấu)", name: "" };
  let customSigB = { title: "ĐẠI DIỆN BÊN B", sub: "(Ký, ghi rõ họ tên và đóng dấu)", name: "" };
  for (let i = startIdx; i < rawLines.length; i++) {
    const t = rawLines[i].trim();
    if (/^ĐẠI DIỆN BÊN A\b/i.test(t) && /BÊN B/i.test(t)) {
      endIdx = i;
      const tailText = rawLines.slice(i).join("\n");
      if (/CÁ NHÂN|NGƯỜI NHẬN KHOÁN/i.test(tailText)) {
        customSigB.title = /NGƯỜI NHẬN KHOÁN/i.test(tailText) ? "BÊN B (NGƯỜI NHẬN KHOÁN)" : "ĐẠI DIỆN BÊN B (CÁ NHÂN)";
        customSigB.sub = "(Ký và ghi rõ họ tên)";
      }
      if (/NGUYỄN ĐÌNH THANH/i.test(tailText)) customSigA.name = "NGUYỄN ĐÌNH THANH";
      if (/THÂN ĐỨC ANH/i.test(tailText)) customSigB.name = "THÂN ĐỨC ANH";
      break;
    }
  }

  const bodyLines = rawLines.slice(startIdx, endIdx);
  const formattedParagraphs: string[] = [];
  let sawMainTitle = false;

  for (let i = 0; i < bodyLines.length; i++) {
    const trimmed = bodyLines[i].trim();
    if (!trimmed) continue;

    const escaped = escapeHtml(trimmed);

    // Main Document Title (first uppercase heading line)
    if (
      !sawMainTitle &&
      /^(HỢP ĐỒNG|QUY CHẾ|BIÊN BẢN|QUYẾT ĐỊNH|THỎA THUẬN|BẢN KHAI)/i.test(trimmed) &&
      trimmed === trimmed.toUpperCase()
    ) {
      sawMainTitle = true;
      formattedParagraphs.push(`<h1 class="doc-title">${escaped}</h1>`);
      continue;
    }

    // Centered subtitle or contract number right under the title
    if (
      sawMainTitle &&
      formattedParagraphs.length <= 3 &&
      (/^\(.*\)$/.test(trimmed) || /^Số(\s+hợp đồng)?\s*:/i.test(trimmed))
    ) {
      formattedParagraphs.push(`<p class="doc-subtitle">${escaped}</p>`);
      continue;
    }

    // Chapter / Article / Party headings
    if (/^(CHƯƠNG\s+[IVX0-9]+|ĐIỀU\s+\d+|Điều\s+\d+)/.test(trimmed)) {
      formattedParagraphs.push(`<p class="article-heading">${escaped}</p>`);
      continue;
    }
    if (/^(BÊN A|BÊN B)\b/.test(trimmed)) {
      formattedParagraphs.push(`<p class="party-heading">${escaped}</p>`);
      continue;
    }

    // Legal basis lines ("Căn cứ ...")
    if (/^(-\s*)?Căn cứ\b/i.test(trimmed)) {
      formattedParagraphs.push(`<p class="legal-basis">${escaped}</p>`);
      continue;
    }

    // Bullet / sub-clause indentation
    if (/^(-|\•|[a-z]\))\s+/.test(trimmed)) {
      formattedParagraphs.push(`<p class="clause-bullet">${escaped}</p>`);
      continue;
    }

    formattedParagraphs.push(`<p class="clause-line">${escaped}</p>`);
  }

  const htmlAttrs = forWord
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"`
    : `lang="vi"`;

  return `<!DOCTYPE html>
<html ${htmlAttrs}>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(doc.title)}</title>
  <style>
    @page { size: A4; margin: 20mm 20mm 20mm 25mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${forWord ? "0" : "64px 16px 40px"};
      background: ${forWord ? "#ffffff" : "#e2e8f0"};
      font-family: "Times New Roman", Times, serif;
      font-size: 13pt;
      line-height: 1.5;
      color: #111111;
    }
    .toolbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 50;
      height: 52px;
      background: #0f172a;
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      font-family: system-ui, -apple-system, sans-serif;
      box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    }
    .toolbar-info { font-size: 13px; color: #cbd5e1; }
    .toolbar-info strong { color: #ffffff; }
    .toolbar-actions { display: flex; gap: 8px; }
    .btn-print {
      background: #C8102E;
      color: #fff;
      border: none;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-print:hover { background: #a60d26; }
    .btn-close {
      background: #334155;
      color: #fff;
      border: none;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .page-sheet {
      width: ${forWord ? "100%" : "210mm"};
      min-height: ${forWord ? "auto" : "297mm"};
      margin: 0 auto;
      padding: ${forWord ? "0" : "20mm 20mm 20mm 25mm"};
      background: #ffffff;
      box-shadow: ${forWord ? "none" : "0 10px 32px rgba(15, 23, 42, 0.18)"};
    }
    .header { text-align: center; margin-bottom: 14pt; }
    .header .country { font-weight: bold; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.2px; }
    .header .motto { font-weight: bold; font-size: 13pt; border-bottom: 1px solid #111; display: inline-block; padding-bottom: 2px; margin-top: 2px; }
    .doc-code-top { text-align: right; font-style: italic; font-size: 11pt; margin-bottom: 8pt; color: #333; }
    .doc-title { text-align: center; font-size: 15pt; font-weight: bold; text-transform: uppercase; margin: 12pt 0 4pt; line-height: 1.35; }
    .doc-subtitle { text-align: center; font-style: italic; font-size: 12pt; margin: 0 0 10pt; color: #222; }
    .legal-basis { font-style: italic; margin: 2pt 0; text-indent: 18pt; text-align: justify; }
    .party-heading { font-weight: bold; margin: 10pt 0 4pt; text-align: left; }
    .article-heading { font-weight: bold; margin: 12pt 0 4pt; text-align: left; page-break-after: avoid; }
    .clause-line { margin: 4pt 0; text-align: justify; }
    .clause-bullet { margin: 3pt 0; padding-left: 16pt; text-align: justify; }
    .sig-table { width: 100%; border-collapse: collapse; margin-top: 28pt; page-break-inside: avoid; }
    .sig-table td { width: 50%; text-align: center; vertical-align: top; padding: 6pt 10pt; }
    .sig-title { font-weight: bold; text-transform: uppercase; font-size: 12.5pt; }
    .sig-sub { font-style: italic; font-size: 11pt; margin-top: 2pt; }
    .sig-space { height: 58pt; }
    .sig-name { font-weight: bold; font-size: 12.5pt; }
    @media print {
      body { padding: 0; background: #ffffff; }
      .toolbar { display: none !important; }
      .page-sheet { width: 100%; min-height: auto; padding: 0; margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  ${
    forWord
      ? ""
      : `<div class="toolbar">
          <div class="toolbar-info"><strong>Xem trước chuẩn khổ giấy A4 (210 × 297 mm)</strong> • Font Times New Roman 13pt (Nghị định 30)</div>
          <div class="toolbar-actions">
            <button class="btn-print" onclick="window.print()">🖨️ In / Lưu thành PDF</button>
            <button class="btn-close" onclick="window.close()">Đóng</button>
          </div>
        </div>`
  }
  <div class="page-sheet">
    <div class="header">
      <div class="country">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
      <div class="motto">Độc lập – Tự do – Hạnh phúc</div>
    </div>
    ${doc.code ? `<div class="doc-code-top">Số: ${escapeHtml(doc.code)}</div>` : ""}
    <div class="content">${formattedParagraphs.join("\n")}</div>
    <table class="sig-table">
      <tr>
        <td>
          <div class="sig-title">${customSigA.title}</div>
          <div class="sig-sub">${customSigA.sub}</div>
          ${
            eSign?.signatureDataUrl
              ? `<div style="margin: 10pt 0 4pt;"><img src="${eSign.signatureDataUrl}" alt="Chữ ký điện tử" style="max-height: 54pt; max-width: 150pt; object-fit: contain;" /></div>
                 <div style="font-size: 9pt; font-style: italic; color: #1d4ed8;">Đã ký điện tử • ${eSign.signedAt ? formatVnDateTime(eSign.signedAt) : ""}</div>`
              : `<div class="sig-space"></div>`
          }
          ${
            eSign?.signerName
              ? `<div class="sig-name">${escapeHtml(eSign.signerName)}</div>`
              : customSigA.name
              ? `<div class="sig-name">${customSigA.name}</div>`
              : ""
          }
        </td>
        <td>
          <div class="sig-title">${customSigB.title}</div>
          <div class="sig-sub">${customSigB.sub}</div>
          <div class="sig-space"></div>
          ${customSigB.name ? `<div class="sig-name">${customSigB.name}</div>` : ""}
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;
}

function openPrintWindow(doc: { title: string; code?: string | null; contentHtml: string; notes?: string | null }) {
  const win = window.open("", "_blank", "width=900,height=950");
  if (!win) {
    toast.error("Trình duyệt đang chặn cửa sổ in, vui lòng cho phép popup!");
    return;
  }
  win.document.write(buildFormalDocumentHtml(doc, false));
  win.document.close();
}

function downloadWordDoc(doc: { title: string; code?: string | null; contentHtml: string; notes?: string | null }) {
  const html = "\uFEFF" + buildFormalDocumentHtml(doc, true);
  const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = (doc.code ? `${doc.code}_` : "") + doc.title.replace(/[^a-zA-Z0-9\u00C0-\u1EF9\-_\s]/g, "").trim().replace(/\s+/g, "_");
  a.href = url;
  a.download = `${safeName || "Maintech_Document"}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success("Đã tải file Word (.doc) chuẩn A4!");
}

const EMPTY_FORM = {
  id: undefined as number | undefined,
  code: "",
  title: "",
  category: "Hợp đồng kinh doanh",
  status: "Bản nháp",
  partyName: "",
  signedDate: "",
  expiresAt: "",
  feeVnd: "",
  feeItems: [] as FeeBreakdownItem[],
  cashflowType: "CHI" as "THU" | "CHI",
  contentHtml: "",
  files: [] as AttachedFile[],
  notes: "",
};

function buildMaintechServiceContract(
  profile: MaintechProfileDTO,
  partner: {
    name: string;
    taxCode: string;
    address: string;
    rep: string;
    repTitle: string;
    phone: string;
    bank: string;
    scope: string;
    cycle: string;
  },
  meta: {
    code: string;
    feeVnd: string;
    signedDate: string;
    expiresAt: string;
  }
) {
  const dot = "....................................";
  const signVn = meta.signedDate ? formatVnDate(meta.signedDate) : "....../....../2026";
  const expVn = meta.expiresAt ? formatVnDate(meta.expiresAt) : "....../....../2027";
  const priceText = meta.feeVnd ? `${formatVndInput(meta.feeVnd)} VNĐ` : `${dot} VNĐ`;
  const mtBank = profile.bankAccount
    ? `${profile.bankAccount}${profile.bankName ? ` tại Ngân hàng ${profile.bankName}` : ""}`
    : `${dot} tại Ngân hàng ${dot}`;

  return `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập – Tự do – Hạnh phúc
----------------------------------------

HỢP ĐỒNG CUNG CẤP DỊCH VỤ KỸ THUẬT & BẢO TRÌ THIẾT BỊ
Số hợp đồng: ${meta.code || "....../2026/HĐDV-MT"}

- Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015;
- Căn cứ Luật Thương mại số 36/2005/QH11 ngày 14/06/2005;
- Căn cứ nhu cầu và năng lực thực tế của hai bên;

Hôm nay, ngày ${signVn}, tại TP. Thuận An, Tỉnh Bình Dương, chúng tôi gồm:

BÊN A (BÊN CUNG CẤP DỊCH VỤ): ${profile.companyName || "CÔNG TY TNHH MAINTECH VIETNAM"}
- Địa chỉ trụ sở: ${profile.address || dot}
- Mã số thuế: ${profile.taxCode || dot} — Điện thoại: ${profile.phone || dot} — Email: ${profile.email || dot}
- Người đại diện: ${profile.representative || dot} — Chức vụ: ${profile.repTitle || "Tổng Giám đốc"}
- Tài khoản ngân hàng: ${mtBank}

BÊN B (BÊN SỬ DỤNG DỊCH VỤ / KHÁCH HÀNG): ${partner.name || dot}
- Địa chỉ trụ sở: ${partner.address || dot}
- Mã số thuế: ${partner.taxCode || dot} — Điện thoại: ${partner.phone || dot}
- Người đại diện: ${partner.rep || dot} — Chức vụ: ${partner.repTitle || dot}
- Tài khoản ngân hàng: ${partner.bank || dot}

Sau khi bàn bạc, hai bên thống nhất ký kết Hợp đồng Cung cấp Dịch vụ với các điều khoản chi tiết sau:

ĐIỀU 1. PHẠM VI DỊCH VỤ & HẠNG MỤC THỰC HIỆN
1.1. Bên A nhận thực hiện dịch vụ kỹ thuật, khảo sát, bảo dưỡng phòng ngừa, sửa chữa và hỗ trợ xử lý sự cố cho Bên B với phạm vi:
   ${partner.scope || "Bảo trì định kỳ, kiểm tra hệ thống cơ khí, thủy lực, điện động lực, PLC và thiết bị nâng hạ/công nghiệp theo Phụ lục đính kèm."}
1.2. Hình thức / Chu kỳ thực hiện: ${partner.cycle || "Định kỳ hàng quý (hoặc theo lịch thống nhất giữa hai bên)"}.
1.3. Chi phí vật tư, phụ tùng thay thế phát sinh ngoài gói dịch vụ (nếu có) sẽ được Bên A báo giá riêng và chỉ thực hiện sau khi Bên B phê duyệt bằng văn bản/email.

ĐIỀU 2. THỜI HẠN HỢP ĐỒNG & CAM KẾT CHẤT LƯỢNG (SLA)
2.1. Thời hạn hiệu lực hợp đồng: Từ ngày ${signVn} đến hết ngày ${expVn}.
2.2. Cam kết phản hồi sự cố kỹ thuật:
   - Hỗ trợ chẩn đoán kỹ thuật từ xa (điện thoại/Zalo/Online): trong vòng 02 giờ kể từ khi nhận thông báo.
   - Cử kỹ sư có mặt tại hiện trường: trong vòng 24 giờ kể từ khi xác nhận sự cố.

ĐIỀU 3. GIÁ TRỊ HỢP ĐỒNG & PHƯƠNG THỨC THANH TOÁN
3.1. Tổng giá trị hợp đồng (Maintech thu): ${priceText} (Chưa bao gồm / Đã bao gồm thuế GTGT theo quy định hiện hành).
3.2. Phương thức thanh toán: Chuyển khoản ngân hàng bằng VNĐ vào tài khoản của Bên A (${mtBank}).
3.3. Thời hạn thanh toán: Trong vòng 15–30 ngày kể từ ngày hai bên ký Biên bản nghiệm thu bàn giao và Bên A xuất hóa đơn GTGT hợp lệ.

ĐIỀU 4. QUYỀN VÀ NGHĨA VỤ CỦA HAI BÊN
4.1. Bên A bố trí đội ngũ kỹ sư có chứng chỉ chuyên môn và tuân thủ đầy đủ quy định an toàn lao động, PCCC tại công trình/nhà máy của Bên B.
4.2. Bên B bàn giao mặt bằng, lịch dừng thiết bị an toàn, cử nhân sự giám sát nghiệm thu và thanh toán đầy đủ, đúng hạn theo Điều 3.

ĐIỀU 5. BẢO MẬT & ĐIỀU KHOẢN CHUNG
5.1. Hai bên cam kết bảo mật thông tin kỹ thuật, đơn giá và tài liệu liên quan đến Hợp đồng.
5.2. Hợp đồng lập thành 02 (hai) bản tiếng Việt có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản và có hiệu lực kể từ ngày ký.

        ĐẠI DIỆN BÊN A                                    ĐẠI DIỆN BÊN B
  ${profile.companyName || "CÔNG TY TNHH MAINTECH VIETNAM"}                    ${partner.name || dot}
      (Ký, ghi rõ họ tên, đóng dấu)                        (Ký, ghi rõ họ tên, đóng dấu)



        ${profile.representative || "Nguyễn Đình Thanh"}                                 ${partner.rep || dot}
          ${profile.repTitle || "Tổng Giám đốc"}`;
}

export default function DocumentsManagerClient({
  initialDocs,
  customers,
  staffList,
  canManageTemplates,
  initialRelatedFinances = [],
  initialCompanyProfile = null,
}: {
  initialDocs: CompanyDocumentDTO[];
  customers: CustomerLite[];
  staffList: StaffLite[];
  canManageTemplates: boolean;
  initialRelatedFinances?: RelatedFinanceDTO[];
  initialCompanyProfile?: Partial<MaintechProfileDTO> | null;
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<CompanyDocumentDTO[]>(initialDocs);
  useEffect(() => setDocs(initialDocs), [initialDocs]);

  const [companyProfile, setCompanyProfile] = useState<MaintechProfileDTO>({
    ...DEFAULT_MAINTECH_PROFILE,
    ...(initialCompanyProfile || {}),
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState<MaintechProfileDTO>({
    ...DEFAULT_MAINTECH_PROFILE,
    ...(initialCompanyProfile || {}),
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [quickPartner, setQuickPartner] = useState({
    name: "",
    taxCode: "",
    address: "",
    rep: "",
    repTitle: "Giám đốc",
    phone: "",
    bank: "",
    scope: "",
    cycle: "Định kỳ hàng quý",
  });

  const [relatedFinances, setRelatedFinances] = useState<RelatedFinanceDTO[]>(initialRelatedFinances);
  useEffect(() => setRelatedFinances(initialRelatedFinances), [initialRelatedFinances]);

  const [activeTab, setActiveTab] = useState<"records" | "templates">("records");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"contract" | "upload" | "template">("contract");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewDoc, setPreviewDoc] = useState<CompanyDocumentDTO | null>(null);

  // Renewal modal state (only for contracts/documents with expiresAt)
  const [renewDoc, setRenewDoc] = useState<CompanyDocumentDTO | null>(null);
  const [renewNewExpiresAt, setRenewNewExpiresAt] = useState("");
  const [renewFeeVnd, setRenewFeeVnd] = useState("");
  const [renewMethod, setRenewMethod] = useState("Chuyển khoản ngân hàng");
  const [renewBank, setRenewBank] = useState("VCB");
  const [renewAccount, setRenewAccount] = useState("");
  const [renewNote, setRenewNote] = useState("");
  const [renewCashflowType, setRenewCashflowType] = useState<"THU" | "CHI">("CHI");
  const [renewSubmitting, setRenewSubmitting] = useState(false);

  // Custom in-app Delete Confirmation modal (no browser default confirm())
  const [deleteTarget, setDeleteTarget] = useState<CompanyDocumentDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Auto-open Seasonal/CTV Contract (BM-09) pre-filled when jumping from Staff "Thuê tiếp"
  const seasonalInitRef = useRef(false);
  useEffect(() => {
    if (seasonalInitRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const staffIdParam = params.get("newSeasonalFor");
    if (!staffIdParam) return;
    const s = staffList.find((x) => String(x.id) === staffIdParam);
    if (!s) return;
    seasonalInitRef.current = true;

    const bm09 = initialDocs.find((d) => d.code === "BM-09");
    const year = new Date().getFullYear();
    const existingCount = initialDocs.filter(
      (d) =>
        d.category !== "Biểu mẫu chuẩn" &&
        ((d.partyName || "").toLowerCase().includes(s.fullName.toLowerCase()) ||
          (d.title || "").toLowerCase().includes(s.fullName.toLowerCase()))
    ).length;
    const batchNo = existingCount + 1;
    const nextCode = `TV-${year}-${String(initialDocs.length + 1).padStart(3, "0")}`;

    let prefilledHtml = bm09?.contentHtml || "";
    if (prefilledHtml) {
      prefilledHtml = prefilledHtml
        .replace(
          "- Họ và tên: ........................................................................................",
          `- Họ và tên: ${s.fullName}`
        )
        .replace(
          "- Điện thoại: .................................... — Email: ....................................",
          `- Điện thoại: ${s.phone || "...................................."} — Email: ${s.email || "...................................."}`
        )
        .replace(
          "- Vị trí / Tay nghề đảm nhận: ....................................................................",
          `- Vị trí / Tay nghề đảm nhận: ${s.roleVi} (${s.department})`
        );
    }

    setActiveTab("records");
    setModalMode("contract");
    setForm({
      ...EMPTY_FORM,
      code: nextCode,
      title: `Hợp đồng Thời vụ / Giao khoán (Đợt ${batchNo}) — ${s.fullName}`,
      category: "Hợp đồng lao động",
      status: "Bản nháp",
      partyName: s.fullName,
      signedDate: new Date().toISOString().slice(0, 10),
      contentHtml: prefilledHtml,
      notes: `Thuê tiếp thời vụ đợt ${batchNo} cho ${s.fullName} (${s.roleVi}).`,
    });
    setModalOpen(true);
    window.history.replaceState({}, "", "/admin/documents");
  }, [staffList, initialDocs]);

  const templateDocs = useMemo(
    () => docs.filter((d) => d.category === "Biểu mẫu chuẩn"),
    [docs]
  );

  const recordDocs = useMemo(
    () => docs.filter((d) => d.category !== "Biểu mẫu chuẩn"),
    [docs]
  );

  const stats = useMemo(() => {
    const totalTemplates = templateDocs.length;
    const totalRecords = recordDocs.length;
    const signed = recordDocs.filter((d) => d.status === "Đã ký bản gốc").length;
    const expiring = recordDocs.filter((d) => {
      if (d.status === "Hết hiệu lực") return false;
      const days = daysUntil(d.expiresAt);
      return days !== null && days <= 30;
    }).length;
    return { totalTemplates, totalRecords, signed, expiring };
  }, [templateDocs, recordDocs]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templateDocs.filter((d) => {
      if (!q) return true;
      return [d.code, d.title, d.partyName, d.notes].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [templateDocs, search]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recordDocs.filter((d) => {
      if (catFilter !== "all" && d.category !== catFilter) return false;
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (q) {
        const hay = [d.code, d.title, d.category, d.partyName, d.notes]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recordDocs, search, catFilter, statusFilter]);

  const openNewTemplateModal = () => {
    const nextCode = `BM-${String(templateDocs.length + 1).padStart(2, "0")}`;
    setModalMode("template");
    setForm({
      ...EMPTY_FORM,
      code: nextCode,
      title: "",
      category: "Biểu mẫu chuẩn",
      status: "Đang áp dụng",
      signedDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const useTemplateForContract = (tpl: CompanyDocumentDTO) => {
    const year = new Date().getFullYear();
    const nextCode = `HS-${year}-${String(recordDocs.length + 1).padStart(3, "0")}`;
    setModalMode("contract");
    setForm({
      ...EMPTY_FORM,
      code: nextCode,
      title: tpl.title,
      category: tpl.title.toLowerCase().includes("lao động") || tpl.title.toLowerCase().includes("bảo mật")
        ? "Hợp đồng lao động"
        : tpl.title.toLowerCase().includes("nghiệm thu")
        ? "Biên bản & Hóa đơn"
        : "Hợp đồng kinh doanh",
      status: "Bản nháp",
      contentHtml: tpl.contentHtml || "",
    });
    setModalOpen(true);
  };

  const openOnlineContractModal = () => {
    const year = new Date().getFullYear();
    const nextCode = `HD-${year}-${String(recordDocs.length + 1).padStart(3, "0")}`;
    const todayIso = new Date().toISOString().slice(0, 10);
    const nextYearIso = addMonthsToDateIso(todayIso, 12);
    setModalMode("contract");
    setQuickPartner({
      name: "",
      taxCode: "",
      address: "",
      rep: "",
      repTitle: "Giám đốc",
      phone: "",
      bank: "",
      scope: "",
      cycle: "Định kỳ hàng quý",
    });
    setForm({
      ...EMPTY_FORM,
      code: nextCode,
      title: "Hợp đồng Cung cấp Dịch vụ & Bảo trì Định kỳ (Maintech)",
      category: "Hợp đồng kinh doanh",
      status: "Bản nháp",
      signedDate: todayIso,
      expiresAt: nextYearIso,
      cashflowType: "THU",
      contentHtml: buildMaintechServiceContract(
        companyProfile,
        {
          name: "",
          taxCode: "",
          address: "",
          rep: "",
          repTitle: "",
          phone: "",
          bank: "",
          scope: "",
          cycle: "Định kỳ hàng quý",
        },
        { code: nextCode, feeVnd: "", signedDate: todayIso, expiresAt: nextYearIso }
      ),
    });
    setModalOpen(true);
  };

  const handleApplyQuickPartnerToContract = () => {
    const generated = buildMaintechServiceContract(companyProfile, quickPartner, {
      code: form.code,
      feeVnd: form.feeVnd,
      signedDate: form.signedDate,
      expiresAt: form.expiresAt,
    });
    setForm((p) => ({
      ...p,
      partyName: quickPartner.name.trim() || p.partyName,
      title:
        quickPartner.name.trim() && p.title.includes("(Maintech)")
          ? `Hợp đồng Dịch vụ & Bảo trì — ${quickPartner.name.trim()}`
          : p.title,
      cashflowType: "THU",
      contentHtml: generated,
    }));
    toast.success("Đã tự điền thông tin Maintech mặc định & thông số đối tác vào Hợp đồng!");
  };

  const handleSaveMaintechProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "saveProfile", profile: profileDraft }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu cấu hình Maintech!");
        return;
      }
      setCompanyProfile(data.profile);
      setProfileModalOpen(false);
      toast.success("Đã lưu cấu hình mặc định Maintech cho các hợp đồng mới!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSavingProfile(false);
    }
  };

  const openUploadDocModal = () => {
    const year = new Date().getFullYear();
    const nextCode = `TL-${year}-${String(docs.length + 1).padStart(3, "0")}`;
    setModalMode("upload");
    setForm({
      ...EMPTY_FORM,
      code: nextCode,
      category: "Pháp lý công ty",
      status: "Đã ký bản gốc",
    });
    setModalOpen(true);
  };

  const openEditModal = (d: CompanyDocumentDTO) => {
    setModalMode(d.contentHtml ? "contract" : "upload");
    setForm({
      id: d.id,
      code: d.code || "",
      title: d.title,
      category: d.category,
      status: d.status,
      partyName: d.partyName || "",
      signedDate: d.signedDate ? d.signedDate.slice(0, 10) : "",
      expiresAt: d.expiresAt ? d.expiresAt.slice(0, 10) : "",
      feeVnd: d.feeVnd ? String(d.feeVnd) : "",
      feeItems: parseFeeItems(d.notes),
      cashflowType: extractDocCashflowType(d.notes),
      contentHtml: d.contentHtml || "",
      files: parseFiles(d.fileUrls),
      notes: d.notes
        ? d.notes
            .replace(/\[DONG_TIEN:\s*(THU|CHI)\]\s*/gi, "")
            .replace(/\[FEE_ITEMS:\[[\s\S]*?\]\]\s*/g, "")
            .trim()
        : "",
    });
    setModalOpen(true);
  };

  const applyTemplate = (key: TemplateKey) => {
    const titleMap: Record<TemplateKey, string> = {
      amc: "Hợp đồng Bảo trì Định kỳ Thiết bị (AMC)",
      service: "Hợp đồng Dịch vụ Kỹ thuật & Sửa chữa",
      labor: "Hợp đồng Lao động",
      nda: "Thỏa thuận Bảo mật & Không cạnh tranh (NDA)",
      handover: "Biên bản Nghiệm thu & Bàn giao Kỹ thuật",
      decision: "Quyết định Bổ nhiệm / Phân công Nhiệm vụ",
    };
    const catMap: Record<TemplateKey, string> = {
      amc: "Hợp đồng kinh doanh",
      service: "Hợp đồng kinh doanh",
      labor: "Hợp đồng lao động",
      nda: "Hợp đồng lao động",
      handover: "Biên bản & Hóa đơn",
      decision: "Pháp lý công ty",
    };
    setForm((p) => ({
      ...p,
      title: p.id ? p.title : titleMap[key],
      category: catMap[key],
      contentHtml: buildTemplate(key, { name: p.partyName }),
    }));
    toast.success("Đã nạp mẫu giấy tờ chuẩn!");
  };

  const autoFillFromCustomer = (customerId: string) => {
    const c = customers.find((x) => String(x.id) === customerId);
    if (!c) return;
    const isService = form.title.toLowerCase().includes("sửa chữa");
    setForm((p) => ({
      ...p,
      partyName: c.companyName,
      category: "Hợp đồng kinh doanh",
      contentHtml: buildTemplate(isService ? "service" : "amc", {
        name: c.companyName,
        taxCode: c.taxCode || "",
        address: c.address || "",
        rep: c.contactPerson || "",
        phone: c.phone || "",
      }),
    }));
    toast.success(`Đã điền thông tin khách hàng "${c.companyName}"!`);
  };

  const autoFillFromStaff = (staffId: string) => {
    const s = staffList.find((x) => String(x.id) === staffId);
    if (!s) return;
    setForm((p) => ({
      ...p,
      title: `Hợp đồng Lao động — ${s.fullName}`,
      partyName: s.fullName,
      category: "Hợp đồng lao động",
      contentHtml: buildTemplate("labor", {
        name: s.fullName,
        role: `${s.roleVi} (${s.department})`,
        phone: s.phone || "",
      }),
    }));
    toast.success(`Đã điền thông tin nhân sự "${s.fullName}"!`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("folder", "documents");
      for (let i = 0; i < files.length; i++) {
        fd.append("files", files[i]);
      }
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data.uploaded)) {
        throw new Error(data.error || "Upload thất bại");
      }
      const newFiles: AttachedFile[] = data.uploaded.map((u: any) => ({
        url: u.url,
        name: u.filename,
      }));
      setForm((p) => ({
        ...p,
        files: [...p.files, ...newFiles],
      }));
      toast.success(`Đã tải ${newFiles.length} file bản gốc lên MinIO S3!`);
    } catch (err: any) {
      toast.error(err?.message || "Lỗi tải file lên S3!");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedNotes = (form.notes || "")
        .replace(/\[DONG_TIEN:\s*(THU|CHI)\]\s*/gi, "")
        .replace(/\[FEE_ITEMS:\[[\s\S]*?\]\]\s*/g, "")
        .trim();
      const validFeeItems = (form.feeItems || []).filter((it) => it.label.trim());
      const feeSummary = summarizeFeeItems(validFeeItems);
      const effectiveFeeVnd =
        validFeeItems.length > 0 && feeSummary.firstYearTotal > 0
          ? String(feeSummary.firstYearTotal)
          : form.feeVnd;
      const prefixes: string[] = [];
      if (form.cashflowType === "THU") prefixes.push("[DONG_TIEN: THU]");
      if (validFeeItems.length > 0) prefixes.push(`[FEE_ITEMS:${JSON.stringify(validFeeItems)}]`);
      const taggedNotes = [...prefixes, cleanedNotes].filter(Boolean).join(" ");
      const res = await fetch("/api/admin/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, feeVnd: effectiveFeeVnd, notes: taggedNotes }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể lưu hồ sơ!");
        return;
      }
      if (form.id) {
        setDocs((prev) => prev.map((d) => (d.id === data.document.id ? data.document : d)));
      } else {
        setDocs((prev) => [data.document, ...prev]);
      }
      toast.success(form.id ? "Đã cập nhật hồ sơ!" : "Đã lưu hồ sơ mới!");
      setModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveRejectDoc = async (doc: CompanyDocumentDTO, action: "approve" | "reject") => {
    try {
      const res = await fetch("/api/admin/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: doc.id, action }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể phê duyệt!");
        return;
      }
      setDocs((prev) => prev.map((item) => (item.id === doc.id ? data.document : item)));
      if (previewDoc?.id === doc.id) {
        setPreviewDoc(data.document);
      }
      toast.success(action === "approve" ? "Đã phê duyệt hồ sơ / hợp đồng!" : "Đã từ chối hồ sơ!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    }
  };

  const openRenewModal = (doc: CompanyDocumentDTO) => {
    setRenewDoc(doc);
    setRenewNewExpiresAt(addMonthsToDateIso(doc.expiresAt, 12));
    const feeItems = parseFeeItems(doc.notes);
    if (feeItems.length > 0) {
      const sum = summarizeFeeItems(feeItems);
      const recurringAnnual = sum.monthly * 12 + sum.quarterly * 4 + sum.yearly;
      setRenewFeeVnd(recurringAnnual > 0 ? String(recurringAnnual) : doc.feeVnd ? String(doc.feeVnd) : "");
    } else {
      setRenewFeeVnd(doc.feeVnd && doc.feeVnd > 0 ? String(doc.feeVnd) : "");
    }
    setRenewCashflowType(extractDocCashflowType(doc.notes));
    setRenewMethod("Chuyển khoản ngân hàng");
    setRenewBank("VCB");
    setRenewAccount("");
    setRenewNote("");
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewDoc || !renewNewExpiresAt) return;
    setRenewSubmitting(true);
    try {
      const cleanAcc = renewAccount.replace(/\s+/g, "");
      const acctDetail =
        renewMethod === "Chuyển khoản ngân hàng"
          ? `${renewBank}${cleanAcc ? ` • ${cleanAcc}` : ""}`
          : renewMethod === "Thẻ tín dụng / Ghi nợ"
          ? `${renewBank}${renewAccount.trim() ? ` • ${renewAccount.trim()}` : ""}`
          : renewMethod === "Ví điện tử / Khác"
          ? renewAccount.trim()
          : "";
      const paymentMethodTag = acctDetail ? `${renewMethod} • ${acctDetail}` : renewMethod;

      const res = await fetch("/api/admin/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "renew",
          id: renewDoc.id,
          newExpiresAt: renewNewExpiresAt,
          feeVnd: Number(renewFeeVnd) || 0,
          cashflowType: renewCashflowType,
          paymentMethodTag,
          note: renewNote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể gia hạn hồ sơ!");
        return;
      }
      setDocs((prev) => prev.map((d) => (d.id === data.document.id ? data.document : d)));
      if (data.financeRecord) {
        setRelatedFinances((prev) => [data.financeRecord, ...prev]);
      }
      if (previewDoc?.id === data.document.id) {
        setPreviewDoc(data.document);
      }
      toast.success(
        data.financeRecord
          ? `Đã gia hạn đến ${formatVnDate(data.document.expiresAt)} và đồng bộ phiếu chi sang Tài chính!`
          : `Đã gia hạn hồ sơ đến ${formatVnDate(data.document.expiresAt)}!`
      );
      setRenewDoc(null);
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối máy chủ!");
    } finally {
      setRenewSubmitting(false);
    }
  };

  const handleDelete = (d: CompanyDocumentDTO) => {
    setDeleteTarget(d);
  };

  const executeDelete = async (d: CompanyDocumentDTO) => {
    try {
      const res = await fetch(`/api/admin/documents?id=${d.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Không thể xóa!");
        return;
      }
      setDocs((prev) => prev.filter((item) => item.id !== d.id));
      if (previewDoc?.id === d.id) setPreviewDoc(null);
      toast.success("Đã xóa hồ sơ!");
      router.refresh();
    } catch {
      toast.error("Lỗi khi xóa!");
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard icon={<FileSignature className="text-indigo-600" size={18} />} bg="bg-indigo-50" label="Biểu mẫu hợp đồng chuẩn" value={stats.totalTemplates} />
        <KpiCard icon={<FileText className="text-blue-600" size={18} />} bg="bg-blue-50" label="Hồ sơ & HĐ đã lưu" value={stats.totalRecords} />
        <KpiCard icon={<CheckCircle2 className="text-emerald-600" size={18} />} bg="bg-emerald-50" label="Đã ký bản gốc (S3)" value={stats.signed} />
        <KpiCard
          icon={<AlertTriangle className={stats.expiring > 0 ? "text-amber-600" : "text-slate-400"} size={18} />}
          bg={stats.expiring > 0 ? "bg-amber-50" : "bg-slate-100"}
          label="Hồ sơ sắp hết hạn (≤ 60d)"
          value={stats.expiring}
        />
      </div>

      {/* Tabs + Toolbar (Clean 2-row layout — no vertical misalignment) */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        {/* Row 1: Tabs + Primary Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap rounded-lg bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("records")}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                activeTab === "records" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Kho Hồ sơ &amp; Bản gốc ({recordDocs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("templates")}
              className={`rounded-md px-3 py-1.5 transition-colors whitespace-nowrap ${
                activeTab === "templates" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Giấy tờ &amp; Hợp đồng Mẫu ({templateDocs.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/trash?tab=DOCUMENT"
              title="Xem hợp đồng & giấy tờ đã xóa trong 30 ngày"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-600 whitespace-nowrap"
            >
              <Trash2 size={13} /> Thùng rác
            </Link>
            {canManageTemplates && (
              <button
                type="button"
                onClick={() => {
                  setProfileDraft(companyProfile);
                  setProfileModalOpen(true);
                }}
                title="Cấu hình thông tin mặc định của Maintech (Tên, MST, Đại diện, STK ngân hàng)"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                <Settings size={14} /> Cấu hình Maintech
              </button>
            )}
            {activeTab === "templates" ? (
              canManageTemplates ? (
                <button
                  type="button"
                  onClick={openNewTemplateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
                >
                  <FileSignature size={14} /> + Thêm Biểu mẫu chuẩn
                </button>
              ) : (
                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-medium text-slate-500">
                  Chỉ Giám đốc / Quản lý được thêm sửa mẫu
                </span>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={openUploadDocModal}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <UploadCloud size={14} /> Lưu bản gốc S3
                </button>
                <button
                  type="button"
                  onClick={openOnlineContractModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#a60d26] whitespace-nowrap"
                >
                  <FileSignature size={14} /> Soạn Hợp đồng Online
                </button>
              </>
            )}
          </div>
        </div>

        {/* Row 2: Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã, tên biểu mẫu, hồ sơ..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none focus:border-[#C8102E] focus:bg-white"
            />
          </div>

          {activeTab === "records" && (
            <>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
              >
                <option value="all">Tất cả loại</option>
                {CATEGORIES.filter((c) => c !== "Biểu mẫu chuẩn").map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#C8102E]"
              >
                <option value="all">Tất cả trạng thái</option>
                {STATUSES.filter((s) => s !== "Đang áp dụng").map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: STANDARD TEMPLATES LIBRARY */}
      {activeTab === "templates" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((tpl) => {
            const publishedDate = (tpl.signedDate || tpl.createdAt).slice(0, 10);
            const usage = getTemplateUsageInfo(tpl.updatedAt || tpl.createdAt);
            const files = parseFiles(tpl.fileUrls);

            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs hover:border-slate-300 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {tpl.code && (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-mono font-bold text-indigo-700">
                          {tpl.code}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          usage.needsReview
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {usage.label}
                      </span>
                    </div>
                    {canManageTemplates && (
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(tpl)}
                          title="Chỉnh sửa biểu mẫu"
                          className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tpl)}
                          title="Xóa biểu mẫu"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewDoc(tpl)}
                    className="mt-2.5 block w-full text-left group"
                  >
                    <h3 className="text-sm font-bold text-slate-900 leading-snug group-hover:text-[#C8102E] transition-colors">
                      {tpl.title}
                    </h3>
                    {tpl.partyName && (
                      <div className="mt-1 text-[11px] font-medium text-slate-500">{tpl.partyName}</div>
                    )}
                    {tpl.notes && (
                      <p className="mt-2 text-xs text-slate-500 line-clamp-2 leading-relaxed">{tpl.notes}</p>
                    )}
                  </button>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                    <span>Ngày đăng: <b className="text-slate-600">{publishedDate}</b></span>
                    <span>Cập nhật: <b className="text-slate-600">{tpl.updatedAt.slice(0, 10)}</b></span>
                    {files.length > 0 && <span className="text-emerald-600 font-medium">• {files.length} file đính kèm</span>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t pt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(tpl)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                  >
                    <Eye size={13} /> Xem trước
                  </button>
                  {tpl.contentHtml && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          downloadWordDoc({
                            title: tpl.title,
                            code: tpl.code,
                            contentHtml: tpl.contentHtml || "",
                          })
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
                      >
                        <Download size={13} /> Word
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintWindow({
                            title: tpl.title,
                            code: tpl.code,
                            contentHtml: tpl.contentHtml || "",
                          })
                        }
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Printer size={13} /> PDF
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => useTemplateForContract(tpl)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    Dùng mẫu
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: SIGNED DOCUMENTS & ARCHIVE (MOBILE CARDS + DESKTOP TABLE) */}
      {activeTab === "records" && (
      <div className="space-y-3">
        {/* Mobile & Compact Card View (no horizontal scrollbar) */}
        <div className="space-y-3 lg:hidden">
          {filteredDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
              Chưa có hồ sơ nào. Bấm <b>&ldquo;Soạn Hợp đồng Online&rdquo;</b> hoặc <b>&ldquo;Lưu bản gốc S3&rdquo;</b> để bắt đầu!
            </div>
          ) : (
            filteredDocs.map((doc) => {
              const files = parseFiles(doc.fileUrls);
              const expDays = daysUntil(doc.expiresAt);
              return (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {doc.code && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-700">
                            {doc.code}
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          {doc.category}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug">{doc.title}</h4>
                      {doc.partyName && (
                        <p className="mt-0.5 text-xs text-slate-500">Bên liên quan: {doc.partyName}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        doc.status === "Đã ký bản gốc"
                          ? "bg-emerald-50 text-emerald-700"
                          : doc.status === "Chờ ký"
                          ? "bg-amber-50 text-amber-700"
                          : doc.status === "Hết hiệu lực"
                          ? "bg-red-50 text-red-600"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {(doc.feeVnd || 0) > 0 && (() => {
                      const isThu = extractDocCashflowType(doc.notes) === "THU";
                      return (
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold border ${
                            isThu
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                              : "bg-amber-50 text-amber-800 border-amber-200/70"
                          }`}
                        >
                          {isThu ? `Thu: +${formatVnd(doc.feeVnd || 0)}` : `Chi: -${formatVnd(doc.feeVnd || 0)}`}
                        </span>
                      );
                    })()}
                    {doc.signedDate && (
                      <span className="text-slate-600">Ký: <strong>{formatVnDate(doc.signedDate)}</strong></span>
                    )}
                    {doc.expiresAt ? (
                      <span
                        className={`font-semibold ${
                          expDays !== null && expDays < 0
                            ? "text-red-600"
                            : expDays !== null && expDays <= 60
                            ? "text-amber-600"
                            : "text-slate-600"
                        }`}
                      >
                        Hạn: {formatVnDate(doc.expiresAt)}
                        {expDays !== null && expDays < 0
                          ? ` (Quá hạn ${Math.abs(expDays)}d)`
                          : expDays !== null && expDays <= 60
                          ? ` (Còn ${expDays}d)`
                          : ""}
                      </span>
                    ) : (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        Vô thời hạn / 1 lần
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        files.length > 0
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      <Paperclip size={11} /> {files.length} file S3
                    </button>
                    {(() => {
                      const rel = getRelatedBundle(doc, recordDocs, relatedFinances);
                      if (rel.totalCount === 0) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Link2 size={11} /> Liên quan ({rel.totalCount})
                        </button>
                      );
                    })()}
                  </div>

                  {canManageTemplates && (
                    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 border border-slate-100">
                      <span>Đăng bởi: <strong className="text-slate-700">@{doc.createdBy || "admin"}</strong> ({formatVnDateTime(doc.createdAt)})</span>
                      {doc.updatedBy &&
                        (doc.updatedBy !== (doc.createdBy || "admin") ||
                          Math.abs(new Date(doc.updatedAt).getTime() - new Date(doc.createdAt).getTime()) > 5000) && (
                          <span>Sửa cuối: <strong className="text-slate-700">@{doc.updatedBy}</strong> ({formatVnDateTime(doc.updatedAt)})</span>
                        )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 py-1.5 px-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Eye size={13} /> Xem chi tiết
                    </button>
                    {doc.expiresAt && (
                      <button
                        type="button"
                        onClick={() => openRenewModal(doc)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <RefreshCw size={13} /> Gia hạn
                      </button>
                    )}
                    {doc.contentHtml && (
                      <button
                        type="button"
                        onClick={() => downloadWordDoc({ title: doc.title, code: doc.code, contentHtml: doc.contentHtml || "" })}
                        className="inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-blue-700 hover:bg-blue-100"
                        title="Tải Word"
                      >
                        <Download size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(doc)}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
                      title="Sửa"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc)}
                      className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-600 hover:bg-red-100"
                      title="Xóa"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Full Table */}
        <div className="hidden lg:block overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Hồ sơ &amp; Đối tác</th>
                <th className="px-4 py-3 whitespace-nowrap">Phân loại</th>
                <th className="px-4 py-3 whitespace-nowrap">Ngày ký / Hạn</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Bản gốc S3</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Trạng thái</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                    Chưa có hồ sơ nào. Bấm <b>&ldquo;Soạn Hợp đồng Online&rdquo;</b> hoặc <b>&ldquo;Lưu bản gốc S3&rdquo;</b> để bắt đầu!
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => {
                  const files = parseFiles(doc.fileUrls);
                  const expDays = daysUntil(doc.expiresAt);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{doc.title}</span>
                          {doc.code && (
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                              {doc.code}
                            </span>
                          )}
                        </div>
                        {doc.partyName && (
                          <div className="mt-0.5 text-xs text-slate-500">Bên liên quan: {doc.partyName}</div>
                        )}
                        {(doc.feeVnd || 0) > 0 && (() => {
                          const isThu = extractDocCashflowType(doc.notes) === "THU";
                          return (
                            <div
                              className={`mt-1 inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-bold border ${
                                isThu
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                  : "bg-amber-50 text-amber-800 border-amber-200/70"
                              }`}
                            >
                              {isThu
                                ? `Thu hợp đồng (Maintech nhận): +${formatVnd(doc.feeVnd || 0)}`
                                : `Phí duy trì / Chi trả: -${formatVnd(doc.feeVnd || 0)}`}
                            </div>
                          );
                        })()}
                        {(() => {
                          const rel = getRelatedBundle(doc, recordDocs, relatedFinances);
                          if (rel.totalCount === 0) return null;
                          return (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="mt-1 ml-1.5 inline-flex items-center gap-1 rounded bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"
                            >
                              <Link2 size={10} /> Liên quan ({rel.totalCount})
                            </button>
                          );
                        })()}
                        {canManageTemplates && (
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                            <span>Đăng bởi <span className="font-semibold text-slate-600">@{doc.createdBy || "admin"}</span> • {formatVnDateTime(doc.createdAt)}</span>
                            {doc.approvalStatus === "Chờ duyệt" ? (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">⏳ Chờ Giám đốc duyệt</span>
                            ) : doc.approvalStatus === "Từ chối" ? (
                              <span className="rounded bg-red-100 px-1.5 py-0.5 font-bold text-red-700">✕ Từ chối (@{doc.approvedBy || "admin"})</span>
                            ) : doc.approvedBy ? (
                              <span className="text-emerald-600 font-medium">✓ Duyệt bởi @{doc.approvedBy}</span>
                            ) : null}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                          {doc.category}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {doc.signedDate ? <div className="text-slate-700">Ký: {formatVnDate(doc.signedDate)}</div> : null}
                        {doc.expiresAt ? (
                          <div
                            className={`text-[11px] font-semibold ${
                              expDays !== null && expDays < 0
                                ? "text-red-600"
                                : expDays !== null && expDays <= 60
                                ? "text-amber-600"
                                : "text-slate-500"
                            }`}
                          >
                            Hạn: {formatVnDate(doc.expiresAt)}
                            {expDays !== null && expDays < 0
                              ? ` (Quá hạn ${Math.abs(expDays)} ngày!)`
                              : expDays !== null && expDays <= 60
                              ? ` (Còn ${expDays} ngày — Cần gia hạn)`
                              : ""}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400">Vô thời hạn / 1 lần</div>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            files.length > 0
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-700"
                          }`}
                        >
                          <Paperclip size={12} /> {files.length} file
                        </button>
                      </td>

                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            doc.status === "Đã ký bản gốc"
                              ? "bg-emerald-50 text-emerald-700"
                              : doc.status === "Chờ ký"
                              ? "bg-amber-50 text-amber-700"
                              : doc.status === "Hết hiệu lực"
                              ? "bg-red-50 text-red-600"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {doc.status}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {doc.contentHtml && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadWordDoc({
                                    title: doc.title,
                                    code: doc.code,
                                    contentHtml: doc.contentHtml || "",
                                    notes: doc.notes,
                                  })
                                }
                                title="Tải file Word (.doc)"
                                className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                              >
                                <Download size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openPrintWindow({
                                    title: doc.title,
                                    code: doc.code,
                                    contentHtml: doc.contentHtml || "",
                                    notes: doc.notes,
                                  })
                                }
                                title="In / Xuất PDF Hợp đồng"
                                className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                              >
                                <Printer size={15} />
                              </button>
                            </>
                          )}
                          {doc.expiresAt && (
                            <button
                              type="button"
                              onClick={() => openRenewModal(doc)}
                              title="Gia hạn hợp đồng / tăng thời gian sử dụng"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <RefreshCw size={12} /> Gia hạn
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            title="Xem chi tiết & bản gốc"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(doc)}
                            title="Chỉnh sửa / Tải thêm bản gốc"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(doc)}
                            title="Xóa hồ sơ"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        </div>
      </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
              <div>
                <h2 className="text-base font-bold">
                  {form.id
                    ? "Cập nhật hồ sơ & giấy tờ"
                    : modalMode === "contract"
                    ? "Soạn Hợp đồng Online (Từ mẫu chuẩn)"
                    : "Lưu giấy tờ / Ảnh chụp bản gốc lên S3"}
                </h2>
                <p className="text-xs text-slate-400">
                  Hỗ trợ in xuất PDF và đính kèm nhiều ảnh chụp / PDF bản gốc có dấu đỏ lên MinIO S3
                </p>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Quick Template + Auto-fill bar */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-900">Bộ 6 mẫu giấy tờ chuẩn (tải được Word .doc &amp; PDF):</span>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => applyTemplate("amc")} className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                      HĐ Bảo trì (AMC)
                    </button>
                    <button type="button" onClick={() => applyTemplate("service")} className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                      HĐ Dịch vụ Kỹ thuật
                    </button>
                    <button type="button" onClick={() => applyTemplate("labor")} className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                      HĐ Lao động
                    </button>
                    <button type="button" onClick={() => applyTemplate("nda")} className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                      Cam kết Bảo mật (NDA)
                    </button>
                    <button type="button" onClick={() => applyTemplate("handover")} className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                      Biên bản Nghiệm thu
                    </button>
                    <button type="button" onClick={() => applyTemplate("decision")} className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
                      QĐ Bổ nhiệm / Phân công
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) autoFillFromCustomer(e.target.value);
                      e.target.value = "";
                    }}
                    className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
                  >
                    <option value="">⚡ Tự điền từ Khách hàng (CRM)...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.companyName}</option>
                    ))}
                  </select>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) autoFillFromStaff(e.target.value);
                      e.target.value = "";
                    }}
                    className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none"
                  >
                    <option value="">⚡ Tự điền từ Nhân sự (/admin/staff)...</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName} ({s.roleVi})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Metadata fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Số / Mã hồ sơ</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="HS-2026-001"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tên giấy tờ / Hợp đồng <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="VD: Giấy phép ĐKKD Maintech / HĐ Bảo trì Cảng SPCT"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phân loại</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {CATEGORIES.filter((c) => canManageTemplates || c !== "Biểu mẫu chuẩn").map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày ký / Cấp</label>
                  <input
                    type="date"
                    value={form.signedDate}
                    onChange={(e) => setForm((p) => ({ ...p, signedDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày hết hạn (nhắc trước 60 ngày)</label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tên đối tác / Nhân sự liên quan</label>
                  <input
                    type="text"
                    value={form.partyName}
                    onChange={(e) => setForm((p) => ({ ...p, partyName: e.target.value }))}
                    placeholder="VD: Cảng SPCT / Viettel IDC / Nguyễn Văn A"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  {(() => {
                    const hasBreakdown = form.feeItems.length > 0;
                    const sum = summarizeFeeItems(form.feeItems);
                    const recurringAnnual = sum.monthly * 12 + sum.quarterly * 4 + sum.yearly;
                    const displayValue = hasBreakdown ? formatVndInput(sum.firstYearTotal) : formatVndInput(form.feeVnd);
                    return (
                      <>
                        <label className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                          <span>Giá trị hợp đồng / Tổng phí (VNĐ)</span>
                          {hasBreakdown && (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                              Tự cộng từ chi tiết
                            </span>
                          )}
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={form.cashflowType}
                            onChange={(e) => setForm((p) => ({ ...p, cashflowType: e.target.value === "THU" ? "THU" : "CHI" }))}
                            className={`shrink-0 rounded-lg border px-2 py-2 text-xs font-bold outline-none ${
                              form.cashflowType === "THU"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                : "border-rose-200 bg-rose-50 text-rose-700"
                            }`}
                          >
                            <option value="THU">🟢 THU (Nhận)</option>
                            <option value="CHI">🔴 CHI (Trả)</option>
                          </select>
                          <div className="relative flex-1">
                            <input
                              type="text"
                              inputMode="numeric"
                              readOnly={hasBreakdown}
                              value={displayValue}
                              onChange={(e) => {
                                if (!hasBreakdown) {
                                  setForm((p) => ({ ...p, feeVnd: parseVndInput(e.target.value) }));
                                }
                              }}
                              placeholder="VD: 450.000 (0 nếu miễn phí)"
                              className={`w-full rounded-lg border px-3 py-2 pr-8 text-sm font-semibold outline-none ${
                                hasBreakdown
                                  ? "border-slate-200 bg-slate-100 text-slate-800 cursor-not-allowed"
                                  : "border-slate-200 bg-white focus:border-[#C8102E]"
                              }`}
                            />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                              đ
                            </span>
                          </div>
                        </div>
                        {hasBreakdown && (
                          <div className="mt-1 text-[11px] text-slate-500">
                            {recurringAnnual > 0
                              ? `Kỳ gia hạn sau tự lấy phí duy trì: ${formatVnd(recurringAnnual)}/năm (bỏ phí cố định 1 lần).`
                              : "Hợp đồng chỉ có phí cố định 1 lần (không lặp lại khi gia hạn)."}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Detailed Fee Breakdown: Fixed (1-time) vs Recurring (Monthly / Quarterly / Yearly) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Chi tiết các khoản phí (Cố định 1 lần vs Duy trì Tháng / Quý / Năm)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tách rõ phí khởi tạo/lắp đặt cố định và phí duy trì Server, bảo trì định kỳ để dễ xem xét &amp; duyệt.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { label: "+ Cố định (1 lần)", cycle: "1 lần (Cố định)", placeholder: "Phí xây dựng Website & ERP" },
                        { label: "+ Hàng tháng", cycle: "Hàng tháng", placeholder: "Phí vận hành Server & bảo trì" },
                        { label: "+ Hàng năm", cycle: "Hàng năm", placeholder: "Phí gia hạn tên miền / bảo trì năm" },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.cycle}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            feeItems: [
                              ...p.feeItems,
                              {
                                id: `fee-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                                label: preset.placeholder,
                                cycle: preset.cycle,
                                amountVnd: 0,
                              },
                            ],
                          }))
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {form.feeItems.length > 0 && (
                  <div className="space-y-2">
                    {form.feeItems.map((it, idx) => (
                      <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={it.label}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              feeItems: p.feeItems.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                            }))
                          }
                          placeholder="Tên hạng mục phí (VD: Thuê Server, Bảo trì...)"
                          className="col-span-12 sm:col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                        />
                        <select
                          value={it.cycle}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              feeItems: p.feeItems.map((x, i) =>
                                i === idx ? { ...x, cycle: e.target.value as FeeCycleType } : x
                              ),
                            }))
                          }
                          className="col-span-6 sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium outline-none focus:border-[#C8102E]"
                        >
                          <option value="1 lần (Cố định)">1 lần (Cố định)</option>
                          <option value="Hàng tháng">Hàng tháng</option>
                          <option value="Hàng quý">Hàng quý</option>
                          <option value="Hàng năm">Hàng năm</option>
                        </select>
                        <div className="relative col-span-5 sm:col-span-3">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={it.amountVnd ? formatVndInput(it.amountVnd) : ""}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                feeItems: p.feeItems.map((x, i) =>
                                  i === idx ? { ...x, amountVnd: Number(parseVndInput(e.target.value)) || 0 } : x
                                ),
                              }))
                            }
                            placeholder="0"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 pr-6 text-xs font-semibold outline-none focus:border-[#C8102E]"
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400">
                            đ
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              feeItems: p.feeItems.filter((_, i) => i !== idx),
                            }))
                          }
                          className="col-span-1 flex justify-center text-slate-400 hover:text-red-600"
                          title="Xóa khoản phí này"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}

                    {(() => {
                      const sum = summarizeFeeItems(form.feeItems);
                      return (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-white border border-slate-200/80 px-3 py-2 text-[11px]">
                          {sum.oneTime > 0 && (
                            <span className="text-slate-700">
                              Cố định (1 lần): <strong>{formatVnd(sum.oneTime)}</strong>
                            </span>
                          )}
                          {sum.monthly > 0 && (
                            <span className="text-blue-700">
                              Duy trì/tháng: <strong>{formatVnd(sum.monthly)}/tháng</strong>
                            </span>
                          )}
                          {sum.quarterly > 0 && (
                            <span className="text-indigo-700">
                              Duy trì/quý: <strong>{formatVnd(sum.quarterly)}/quý</strong>
                            </span>
                          )}
                          {sum.yearly > 0 && (
                            <span className="text-amber-700">
                              Duy trì/năm: <strong>{formatVnd(sum.yearly)}/năm</strong>
                            </span>
                          )}
                          <span className="ml-auto font-bold text-slate-900">
                            Tổng dự kiến năm đầu: {formatVnd(sum.firstYearTotal)}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Upload original scanned images / PDFs to S3 */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Ảnh chụp / File PDF bản gốc (Lưu trực tiếp lên MinIO S3)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Có thể chọn nhiều ảnh (trang 1, trang 2, trang dấu đỏ...) hoặc file PDF
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {uploading ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                    {uploading ? "Đang tải lên S3..." : "Tải ảnh / PDF bản gốc"}
                  </button>
                </div>

                {form.files.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {form.files.map((f, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 rounded-lg border bg-white p-2">
                        {f.url.toLowerCase().endsWith(".pdf") ? (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-red-50 text-red-600 font-bold text-[10px]">
                            PDF
                          </div>
                        ) : (
                          <img src={f.url} alt={f.name} className="h-10 w-10 shrink-0 rounded object-cover bg-slate-100" />
                        )}
                        <a
                          href={f.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 truncate text-xs font-medium text-blue-600 hover:underline"
                        >
                          {f.name}
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              files: p.files.filter((_, i) => i !== idx),
                            }))
                          }
                          className="rounded p-1 text-slate-400 hover:text-red-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Maintech Service Contract Builder (Default THU + Saved Maintech Profile + Fast Partner Fields) */}
              {modalMode === "contract" && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Zap size={14} className="text-emerald-600" />
                        Tạo nhanh Hợp đồng Dịch vụ Maintech (Mặc định 🟢 THU)
                      </div>
                      <div className="text-[11px] text-emerald-700">
                        Tự điền sẵn thông tin mặc định của <strong>{companyProfile.companyName}</strong> — chỉ cần nhập thông số Bên B bên dưới, vẫn sửa chi tiết văn bản thoải mái.
                      </div>
                    </div>
                    {customers.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const c = customers.find((x) => String(x.id) === e.target.value);
                          if (!c) return;
                          setQuickPartner((p) => ({
                            ...p,
                            name: c.companyName,
                            taxCode: c.taxCode || "",
                            address: c.address || "",
                            rep: c.contactPerson || "",
                            phone: c.phone || "",
                          }));
                        }}
                        className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-600"
                      >
                        <option value="">-- Chọn nhanh KH từ CRM --</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>{c.companyName}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={quickPartner.name}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Tên Công ty / Cá nhân Bên B *"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600 sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={quickPartner.taxCode}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, taxCode: e.target.value }))}
                      placeholder="Mã số thuế Bên B"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={quickPartner.address}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, address: e.target.value }))}
                      placeholder="Địa chỉ trụ sở Bên B"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600 sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={quickPartner.phone}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="Điện thoại Bên B"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={quickPartner.rep}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, rep: e.target.value }))}
                      placeholder="Người đại diện Bên B"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={quickPartner.repTitle}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, repTitle: e.target.value }))}
                      placeholder="Chức vụ (VD: Giám đốc)"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={quickPartner.bank}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, bank: e.target.value }))}
                      placeholder="STK & Ngân hàng Bên B"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={quickPartner.scope}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, scope: e.target.value }))}
                      placeholder="Phạm vi thiết bị / Công việc (VD: Bảo trì 04 cẩu RTG...)"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600 sm:col-span-2"
                    />
                    <select
                      value={quickPartner.cycle}
                      onChange={(e) => setQuickPartner((p) => ({ ...p, cycle: e.target.value }))}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    >
                      <option value="Định kỳ hàng tháng">Định kỳ hàng tháng</option>
                      <option value="Định kỳ hàng quý">Định kỳ hàng quý</option>
                      <option value="Định kỳ 06 tháng/lần">Định kỳ 06 tháng/lần</option>
                      <option value="Trọn gói 01 lần theo dự án">Trọn gói 01 lần</option>
                    </select>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleApplyQuickPartnerToContract}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Zap size={13} /> Đổ thông số vào văn bản Hợp đồng
                    </button>
                  </div>
                </div>
              )}

              {/* Online Contract Text Editor */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Nội dung Hợp đồng Online (để chỉnh sửa &amp; In / Xuất PDF)
                  </label>
                  {form.contentHtml && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          downloadWordDoc({
                            title: form.title || "Maintech_Document",
                            code: form.code,
                            contentHtml: form.contentHtml,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <Download size={13} /> Tải file Word (.doc)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintWindow({
                            title: form.title || "Hợp đồng Maintech",
                            code: form.code,
                            contentHtml: form.contentHtml,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <Printer size={13} /> In / Lưu PDF
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  rows={10}
                  value={form.contentHtml}
                  onChange={(e) => setForm((p) => ({ ...p, contentHtml: e.target.value }))}
                  placeholder="Bấm một trong 3 nút Mẫu Hợp đồng ở trên để tạo nhanh nội dung chuẩn, hoặc bỏ trống nếu chỉ lưu ảnh/PDF bản gốc..."
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-800 outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#a60d26] disabled:opacity-60">
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Lưu hồ sơ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL (Original Scans + Contract Content) */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 sm:p-4 backdrop-blur-xs">
          <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b bg-slate-900 px-5 py-4 text-white">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold leading-snug">{previewDoc.title}</h2>
                <p className="mt-0.5 text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>{previewDoc.code ? `${previewDoc.code} • ` : ""}{previewDoc.category} • {previewDoc.status}</span>
                  {(previewDoc.feeVnd || 0) > 0 && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
                      Phí: {formatVnd(previewDoc.feeVnd || 0)}
                    </span>
                  )}
                </p>
                {canManageTemplates && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Đăng bởi <strong className="text-slate-200">@{previewDoc.createdBy || "admin"}</strong> lúc {formatVnDateTime(previewDoc.createdAt)}
                    {previewDoc.updatedBy ? ` • Cập nhật cuối: @${previewDoc.updatedBy} (${formatVnDateTime(previewDoc.updatedAt)})` : ""}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setPreviewDoc(null)} className="rounded-lg p-1 text-slate-400 hover:text-white shrink-0">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Executive Approval Action Bar (Director reads full PDF/text before approving) */}
              {previewDoc.approvalStatus === "Chờ duyệt" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5">
                  <div className="text-xs text-amber-900">
                    <div className="font-bold">⏳ Hồ sơ / Hợp đồng đang chờ Giám đốc đọc và phê duyệt trước khi ký</div>
                    <div className="text-[11px] text-amber-800 mt-0.5">
                      Người tạo: <strong>@{previewDoc.createdBy || "staff"}</strong> • Lúc {formatVnDateTime(previewDoc.createdAt)}
                    </div>
                  </div>
                  {canManageTemplates && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApproveRejectDoc(previewDoc, "approve")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 size={14} /> Phê duyệt cho ký
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveRejectDoc(previewDoc, "reject")}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        <X size={14} /> Từ chối
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Itemized Fee Breakdown Table in Preview Modal (if configured) */}
              {(() => {
                const feeItems = parseFeeItems(previewDoc.notes);
                if (feeItems.length === 0) return null;
                const sum = summarizeFeeItems(feeItems);
                const isThu = extractDocCashflowType(previewDoc.notes) === "THU";
                return (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Bảng chi tiết các khoản phí ({isThu ? "🟢 THU — Maintech nhận" : "🔴 CHI — Maintech trả"})
                      </h3>
                      <span className={`text-xs font-extrabold ${isThu ? "text-emerald-700" : "text-rose-700"}`}>
                        Dự kiến năm đầu: {isThu ? "+" : "-"}{formatVnd(sum.firstYearTotal)}
                      </span>
                    </div>
                    <div className="divide-y divide-slate-200/70 rounded-lg border border-slate-200 bg-white overflow-hidden">
                      {feeItems.map((it) => (
                        <div key={it.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                it.cycle === "1 lần (Cố định)"
                                  ? "bg-slate-100 text-slate-700"
                                  : it.cycle === "Hàng tháng"
                                  ? "bg-blue-50 text-blue-700"
                                  : it.cycle === "Hàng quý"
                                  ? "bg-indigo-50 text-indigo-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {it.cycle}
                            </span>
                            <span className="font-semibold text-slate-800">{it.label}</span>
                          </div>
                          <span className={`font-bold whitespace-nowrap ${isThu ? "text-emerald-600" : "text-rose-600"}`}>
                            {formatVnd(it.amountVnd)}
                            {it.cycle === "Hàng tháng" ? "/tháng" : it.cycle === "Hàng quý" ? "/quý" : it.cycle === "Hàng năm" ? "/năm" : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Related Contracts, Renewal Chain & Linked Finance (ONLY shown if this contract has renewals or related records; standalone contracts stay clean!) */}
              {(() => {
                const rel = getRelatedBundle(previewDoc, recordDocs, relatedFinances);
                return (
                  <>
                    {previewDoc.expiresAt && previewDoc.category !== "Biểu mẫu chuẩn" && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                        <div className="text-xs text-emerald-900">
                          <strong>Hợp đồng / Hồ sơ có thời hạn:</strong> Hết hạn ngày{" "}
                          <strong>{formatVnDate(previewDoc.expiresAt)}</strong>
                          {daysUntil(previewDoc.expiresAt) !== null && (
                            <span className="ml-1 text-emerald-700">
                              ({(daysUntil(previewDoc.expiresAt) || 0) >= 0 ? `còn ${daysUntil(previewDoc.expiresAt)} ngày` : `quá hạn ${Math.abs(daysUntil(previewDoc.expiresAt) || 0)} ngày`})
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openRenewModal(previewDoc)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <RefreshCw size={13} /> Gia hạn &amp; Thanh toán
                        </button>
                      </div>
                    )}

                    {rel.totalCount > 0 && (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-800">
                            <Link2 size={14} /> Chuỗi Gia hạn &amp; Hợp đồng liên quan ({rel.totalCount})
                          </h3>
                          <Link
                            href="/admin/finance"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C8102E] hover:underline"
                          >
                            Mở Sổ Tài chính <ExternalLink size={11} />
                          </Link>
                        </div>

                        {/* Renewal Timeline */}
                        {rel.renewals.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-slate-600">Lịch sử các kỳ gia hạn ({rel.renewals.length}):</div>
                            <div className="divide-y divide-indigo-100 rounded-lg border border-indigo-100 bg-white overflow-hidden">
                              {rel.renewals.map((item, i) => (
                                <div key={i} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                                  <div>
                                    <div className="font-semibold text-slate-800">
                                      Gia hạn: {item.fromDate ? formatVnDate(item.fromDate) : "—"} →{" "}
                                      <span className="text-emerald-700">{formatVnDate(item.toDate)}</span>
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      Thực hiện bởi <strong>@{item.by || "admin"}</strong> • {formatVnDateTime(item.at)}
                                      {item.paymentMethod ? ` • ${item.paymentMethod}` : ""}
                                      {item.note ? ` • ${item.note}` : ""}
                                    </div>
                                  </div>
                                  {item.feeVnd > 0 && (
                                    <span className="rounded bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">
                                      {formatVnd(item.feeVnd)}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Related Contracts (same partner / same code family) */}
                        {rel.relatedDocs.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-slate-600">Hợp đồng / Hồ sơ liên quan ({rel.relatedDocs.length}):</div>
                            <div className="space-y-1.5">
                              {rel.relatedDocs.map((other) => (
                                <button
                                  key={other.id}
                                  type="button"
                                  onClick={() => setPreviewDoc(other)}
                                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-indigo-100 bg-white px-3 py-2 text-left text-xs hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 truncate">{other.title}</div>
                                    <div className="text-[11px] text-slate-500">
                                      {other.code || "—"} • {other.category}
                                      {other.expiresAt ? ` • Hạn: ${formatVnDate(other.expiresAt)}` : " • Vô thời hạn"}
                                    </div>
                                  </div>
                                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                    Mở xem →
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Linked Finance Records */}
                        {rel.relatedFins.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-slate-600">Phiếu Tài chính liên quan ({rel.relatedFins.length}):</div>
                            <div className="divide-y divide-indigo-100 rounded-lg border border-indigo-100 bg-white overflow-hidden">
                              {rel.relatedFins.map((f) => (
                                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-800 truncate">{f.title}</div>
                                    <div className="text-[11px] text-slate-500">
                                      <span className="font-mono">{f.code}</span> • Ngày: {formatVnDate(f.recordDate)} •{" "}
                                      <span className={f.status === "Đã thanh toán" ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>
                                        {f.status}
                                      </span>
                                    </div>
                                  </div>
                                  <span className="font-bold text-rose-600 whitespace-nowrap">
                                    -{formatVnd(f.amountVnd)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Attached S3 files with live PDF viewer & Word cards */}
              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Bản gốc đính kèm trên MinIO S3 ({parseFiles(previewDoc.fileUrls).length})
                </h3>
                {parseFiles(previewDoc.fileUrls).length === 0 ? (
                  <p className="rounded-lg border border-dashed py-6 text-center text-xs text-slate-400">
                    Chưa có file ảnh/PDF bản gốc. Bấm nút Sửa để tải bản gốc lên S3.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {parseFiles(previewDoc.fileUrls).map((f, idx) => {
                      const lower = f.url.toLowerCase();
                      const isPdf = lower.endsWith(".pdf");
                      const isWord = lower.endsWith(".docx") || lower.endsWith(".doc");
                      const inlineUrl = getProxyFileUrl(f.url, false);
                      const downloadUrl = getProxyFileUrl(f.url, true);

                      if (isPdf) {
                        return (
                          <div key={idx} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-3.5 py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-extrabold text-red-700">PDF</span>
                                <span className="truncate text-xs font-semibold text-slate-800">{f.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={inlineUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <ExternalLink size={12} /> Mở tab mới
                                </a>
                                <a
                                  href={downloadUrl}
                                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                >
                                  <Download size={12} /> Tải PDF
                                </a>
                              </div>
                            </div>
                            <iframe
                              src={inlineUrl}
                              title={f.name}
                              className="h-[420px] sm:h-[520px] w-full bg-white"
                            />
                          </div>
                        );
                      }

                      if (isWord) {
                        return (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-extrabold text-white shadow-2xs">
                                DOC
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-slate-900">{f.name}</div>
                                <div className="text-[11px] text-slate-500">Tài liệu Microsoft Word bản gốc lưu trên MinIO S3</div>
                              </div>
                            </div>
                            <a
                              href={downloadUrl}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shrink-0"
                            >
                              <Download size={13} /> Tải file Word
                            </a>
                          </div>
                        );
                      }

                      return (
                        <a
                          key={idx}
                          href={inlineUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group block overflow-hidden rounded-xl border bg-slate-50 p-2 hover:border-[#C8102E] transition-colors"
                        >
                          <img src={inlineUrl} alt={f.name} className="max-h-80 w-full rounded-lg object-contain bg-white" />
                          <div className="mt-2 flex items-center justify-between gap-2 px-1 text-xs font-medium text-slate-700">
                            <span className="truncate">{f.name}</span>
                            <ExternalLink size={13} className="shrink-0 text-slate-400 group-hover:text-[#C8102E]" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Contract Text */}
              {previewDoc.contentHtml && (
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Nội dung Hợp đồng Online
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadWordDoc({
                            title: previewDoc.title,
                            code: previewDoc.code,
                            contentHtml: previewDoc.contentHtml || "",
                            notes: previewDoc.notes,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <Download size={13} /> Tải Word (.doc)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrintWindow({
                            title: previewDoc.title,
                            code: previewDoc.code,
                            contentHtml: previewDoc.contentHtml || "",
                            notes: previewDoc.notes,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Printer size={13} /> In / Xuất PDF
                      </button>
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap rounded-xl border bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
                    {previewDoc.contentHtml}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RENEWAL & PAYMENT MODAL (Only for renewable contracts with expiresAt) */}
      {renewDoc && (() => {
        const cleanAcc = renewAccount.replace(/\s+/g, "");
        const payAmt = Math.max(0, Math.round(Number(renewFeeVnd) || 0));
        const qrUrl =
          renewMethod === "Chuyển khoản ngân hàng" && cleanAcc.length >= 6 && payAmt > 0
            ? `https://img.vietqr.io/image/${renewBank}-${encodeURIComponent(cleanAcc)}-compact2.png?amount=${payAmt}&addInfo=${encodeURIComponent(
                `GH ${renewDoc.code || renewDoc.title}`.slice(0, 60)
              )}`
            : null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                    <RefreshCw size={16} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold truncate">Gia hạn Hợp đồng / Hồ sơ</h2>
                    <p className="text-[11px] text-slate-400 truncate">
                      {renewDoc.code ? `${renewDoc.code} • ` : ""}{renewDoc.title}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRenewDoc(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white"
                >
                  <X size={19} />
                </button>
              </div>

              <form onSubmit={handleRenewSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs flex items-center justify-between">
                  <span className="text-slate-500">Hạn sử dụng hiện tại:</span>
                  <strong className="text-slate-900">{formatVnDate(renewDoc.expiresAt)}</strong>
                </div>

                {/* Quick Extension Buttons */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Chọn nhanh thời gian gia hạn thêm
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: "+6 tháng", months: 6 },
                      { label: "+1 năm", months: 12 },
                      { label: "+2 năm", months: 24 },
                      { label: "+3 năm", months: 36 },
                    ].map((opt) => {
                      const target = addMonthsToDateIso(renewDoc.expiresAt, opt.months);
                      const active = renewNewExpiresAt === target;
                      return (
                        <button
                          key={opt.months}
                          type="button"
                          onClick={() => setRenewNewExpiresAt(target)}
                          className={`rounded-lg border py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày hết hạn mới *</label>
                    <input
                      type="date"
                      required
                      value={renewNewExpiresAt}
                      onChange={(e) => setRenewNewExpiresAt(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Giá trị / Phí gia hạn kỳ mới (VNĐ)</label>
                    <div className="flex gap-1.5">
                      <select
                        value={renewCashflowType}
                        onChange={(e) => setRenewCashflowType(e.target.value === "THU" ? "THU" : "CHI")}
                        className={`shrink-0 rounded-lg border px-2 py-2 text-xs font-bold outline-none ${
                          renewCashflowType === "THU"
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        <option value="THU">🟢 THU</option>
                        <option value="CHI">🔴 CHI</option>
                      </select>
                      <div className="relative flex-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatVndInput(renewFeeVnd)}
                          onChange={(e) => setRenewFeeVnd(parseVndInput(e.target.value))}
                          placeholder="VD: 450.000"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 pr-7 text-sm font-semibold outline-none focus:border-[#C8102E]"
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                          đ
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">Phương thức thanh toán</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: "Chuyển khoản ngân hàng", label: "Chuyển khoản", icon: <Landmark size={13} /> },
                      { key: "Tiền mặt", label: "Tiền mặt", icon: <Banknote size={13} /> },
                      { key: "Thẻ tín dụng / Ghi nợ", label: "Thẻ NH / Tín dụng", icon: <CreditCard size={13} /> },
                      { key: "Ví điện tử / Khác", label: "Ví điện tử / Khác", icon: <Smartphone size={13} /> },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setRenewMethod(opt.key)}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                          renewMethod === opt.key
                            ? "border-[#C8102E] bg-rose-50 text-[#C8102E]"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {opt.icon}
                        <span className="truncate">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {renewMethod === "Chuyển khoản ngân hàng" && (
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={renewBank}
                        onChange={(e) => setRenewBank(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#C8102E]"
                      >
                        <option value="VCB">Vietcombank (VCB)</option>
                        <option value="TCB">Techcombank (TCB)</option>
                        <option value="MB">MB Bank (MB)</option>
                        <option value="ACB">ACB</option>
                        <option value="BIDV">BIDV</option>
                        <option value="ICB">VietinBank (ICB)</option>
                        <option value="VPB">VPBank (VPB)</option>
                      </select>
                      <input
                        type="text"
                        value={renewAccount}
                        onChange={(e) => setRenewAccount(e.target.value)}
                        placeholder="Số TK nhận (tạo VietQR)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono outline-none focus:border-[#C8102E]"
                      />
                    </div>
                    {qrUrl && (
                      <div className="flex flex-col items-center rounded-lg border bg-white p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={qrUrl} alt="VietQR" className="max-h-52 w-auto object-contain" />
                      </div>
                    )}
                  </div>
                )}

                {renewMethod !== "Chuyển khoản ngân hàng" && renewMethod !== "Tiền mặt" && (
                  <input
                    type="text"
                    value={renewAccount}
                    onChange={(e) => setRenewAccount(e.target.value)}
                    placeholder="Ngân hàng / 4 số cuối thẻ / tên ví..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#C8102E]"
                  />
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Ghi chú kỳ gia hạn</label>
                  <input
                    type="text"
                    value={renewNote}
                    onChange={(e) => setRenewNote(e.target.value)}
                    placeholder="VD: Đã xuất hóa đơn VAT, gia hạn qua Viettel IDC..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#C8102E]"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t pt-3.5">
                  <button
                    type="button"
                    onClick={() => setRenewDoc(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={renewSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {renewSubmitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                    Xác nhận Gia hạn
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* CUSTOM IN-APP DELETE CONFIRMATION MODAL (No browser default confirm()) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200/80">
            <div className="p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Trash2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-slate-900">Xác nhận xóa hồ sơ</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Bạn có chắc chắn muốn xóa hồ sơ / hợp đồng này khỏi kho lưu trữ?
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <div className="font-bold text-slate-900 leading-snug">{deleteTarget.title}</div>
                <div className="mt-0.5 text-slate-500">
                  {deleteTarget.code ? `${deleteTarget.code} • ` : ""}{deleteTarget.category}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await executeDelete(deleteTarget);
                    setDeleteTarget(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 size={13} className="animate-spin" />}
                Xóa hồ sơ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAINTECH DEFAULT COMPANY PROFILE MODAL */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
                  <Settings size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold">Cấu hình thông tin mặc định Maintech</h2>
                  <p className="text-[11px] text-slate-400">Tự động điền vào mọi hợp đồng dịch vụ tạo mới</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveMaintechProfile} className="flex-1 overflow-y-auto p-5 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tên công ty (Bên cung cấp)</label>
                <input
                  type="text"
                  required
                  value={profileDraft.companyName}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, companyName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-[#C8102E]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Địa chỉ trụ sở</label>
                <input
                  type="text"
                  value={profileDraft.address}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mã số thuế</label>
                  <input
                    type="text"
                    value={profileDraft.taxCode}
                    onChange={(e) => setProfileDraft((p) => ({ ...p, taxCode: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Điện thoại</label>
                  <input
                    type="text"
                    value={profileDraft.phone}
                    onChange={(e) => setProfileDraft((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Người đại diện pháp luật</label>
                  <input
                    type="text"
                    value={profileDraft.representative}
                    onChange={(e) => setProfileDraft((p) => ({ ...p, representative: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Chức vụ</label>
                  <input
                    type="text"
                    value={profileDraft.repTitle}
                    onChange={(e) => setProfileDraft((p) => ({ ...p, repTitle: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email công ty</label>
                  <input
                    type="text"
                    value={profileDraft.email}
                    onChange={(e) => setProfileDraft((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Số TK ngân hàng Maintech</label>
                  <input
                    type="text"
                    value={profileDraft.bankAccount}
                    onChange={(e) => setProfileDraft((p) => ({ ...p, bankAccount: e.target.value }))}
                    placeholder="VD: 0123456789"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:border-[#C8102E]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tên Ngân hàng Maintech</label>
                <input
                  type="text"
                  value={profileDraft.bankName}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, bankName: e.target.value }))}
                  placeholder="VD: Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank) - CN Bình Dương"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#C8102E]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-3.5">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#a60d26] disabled:opacity-60"
                >
                  {savingProfile && <Loader2 size={13} className="animate-spin" />}
                  Lưu cấu hình mặc định
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  icon,
  bg,
  label,
  value,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-slate-500 truncate">{label}</div>
        <div className="text-xl font-bold leading-tight text-slate-900">{value}</div>
      </div>
    </div>
  );
}
