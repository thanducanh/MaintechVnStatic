// 📍 File: src/app/admin/crm/CrmEmailModal.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  X,
  Mail,
  Send,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Clock,
  CheckSquare,
  Square,
  Sparkles,
  AlertTriangle,
  Filter,
  Eye,
  Pencil,
  Copy,
  ShieldAlert,
} from "lucide-react";
import type { CustomerDTO } from "./CrmManagerClient";
import { parseCustomerNotes } from "@/lib/crm-meta";
import {
  buildRichEmailHtml,
  EMAIL_COOLDOWN_DAYS,
  getEmailCooldownStatus,
} from "@/lib/crm-email-template";

type TemplateIndustryTag = "ALL" | "PORT" | "FB" | "HEAVY";

interface EmailTemplate {
  id: string;
  label: string;
  targetTag: TemplateIndustryTag;
  targetName: string;
  subject: string;
  body: string;
}

function classifyCustomerIndustry(industry: string): "PORT" | "FB" | "HEAVY" | "OTHER" {
  const s = (industry || "").toLowerCase();
  if (s.includes("cảng") || s.includes("logistics")) return "PORT";
  if (s.includes("f&b") || s.includes("thực phẩm") || s.includes("sữa") || s.includes("đồ uống"))
    return "FB";
  if (s.includes("công nghiệp") || s.includes("nâng hạ") || s.includes("thép") || s.includes("kho"))
    return "HEAVY";
  return "OTHER";
}

const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "port-crane",
    label: "🚢 Cảng biển (Cẩu RTG/MHC/Spreader)",
    targetTag: "PORT",
    targetName: "Cảng biển & Logistics",
    subject:
      "[Maintech Vietnam] Giải pháp Bảo trì & Đại tu Thiết bị Cảng (RTG, MHC, Reach Stacker, Bromma)",
    body: `Kính gửi {{NGUOI_LIEN_HE}} – {{TEN_CONG_TY}},

Công ty TNHH Maintech Vietnam (MST: 3702888448) xin gửi lời chào trân trọng tới Quý Cảng / Quý Công ty.

Với đội ngũ kỹ sư trưởng hơn 20 năm kinh nghiệm được đào tạo trực tiếp từ các hãng OEM hàng đầu (Kalmar, Gottwald, Bromma, PAT-Krüger), Maintech Vietnam chuyên cung cấp dịch vụ kỹ thuật chuyên sâu cho ngành Cảng biển & Container:
• Bảo trì định kỳ (AMC) & ứng cứu sự cố 24/7 cho cẩu RTG, RMG, cẩu bờ MHC, xe nâng Reach Stacker & Empty Stacker.
• Đại tu khung chụp Spreader Bromma / Elme (Twistlock, Flipper, PLC/SCS2, bộ nguồn thủy lực).
• Cân chỉnh cảm biến tải trọng PAT-Krüger, tủ điện PLC Siemens/ABB và cung cấp phụ tùng chính hãng OEM.

Quý Công ty có thể xem & tải Hồ sơ Năng lực (Company Profile PDF) tại:
https://maintechvn.com.vn/profile

Rất mong có cơ hội đồng hành kỹ thuật cùng {{TEN_CONG_TY}}.

Trân trọng,
Ban Giám đốc – Công ty TNHH Maintech Vietnam
Hotline / Zalo 24/7: +84 918 458 399`,
  },
  {
    id: "fb-factory",
    label: "🏭 Nhà máy F&B (Dây chuyền & Kho Hänel)",
    targetTag: "FB",
    targetName: "Nhà máy F&B",
    subject:
      "[Maintech Vietnam] Giải pháp Bảo trì Dây chuyền Chiết rót – Đóng gói F&B & Kho Tự động Hänel",
    body: `Kính gửi {{NGUOI_LIEN_HE}} – {{TEN_CONG_TY}},

Công ty TNHH Maintech Vietnam (MST: 3702888448) xin gửi lời chào trân trọng tới Quý Nhà máy.

Maintech Vietnam cung cấp đội ngũ kỹ sư tự động hóa & cơ khí chuyên sâu đạt chứng chỉ hãng (Krones, Hänel) phục vụ các nhà máy Thực phẩm, Đồ uống & Sữa hàng đầu:
• Bảo trì tổng thể định kỳ (Shutdown Overhaul) cụm chiết rót, đóng nắp, dán nhãn và băng tải tốc độ cao chuẩn vệ sinh ISO/HACCP.
• Sửa chữa, hiệu chuẩn tủ điện PLC/HMI, Servo Drive, biến tần và cảm biến quang kiểm tra sản phẩm.
• Lắp đặt, bảo trì hệ thống kho lưu trữ tự động đứng Hänel (Lean-Lift / Rotomat) và hệ thống khí nén – bơm CIP inox.

Quý Nhà máy có thể xem & tải Hồ sơ Năng lực (Company Profile PDF) tại:
https://maintechvn.com.vn/profile

Rất mong có cơ hội khảo sát & hỗ trợ kỹ thuật cùng {{TEN_CONG_TY}}.

Trân trọng,
Ban Giám đốc – Công ty TNHH Maintech Vietnam
Hotline / Zalo 24/7: +84 918 458 399`,
  },
  {
    id: "heavy-lifting",
    label: "🏗️ Cầu trục & Công nghiệp nặng",
    targetTag: "HEAVY",
    targetName: "Công nghiệp nặng / Nâng hạ",
    subject:
      "[Maintech Vietnam] Lắp đặt, Cải tạo Biến tần Chống lắc & Bảo trì Cầu trục Nhà xưởng",
    body: `Kính gửi {{NGUOI_LIEN_HE}} – {{TEN_CONG_TY}},

Công ty TNHH Maintech Vietnam (MST: 3702888448) xin gửi lời chào trân trọng tới Quý Công ty.

Chúng tôi chuyên cung cấp giải pháp trọn gói cho hệ thống thiết bị nâng hạ nhà xưởng kết cấu thép, cơ khí và kho bãi công nghiệp:
• Thiết kế, lắp đặt mới & đại tu cầu trục dầm đơn/đôi, cổng trục 1–50 tấn và sàn nâng thủy lực Dock Leveler.
• Cải tạo tủ điện biến tần khởi động mềm giúp nâng hạ êm ái, chống lắc tải, tiết kiệm ~18% điện năng tiêu thụ.
• Thay ray điện an toàn 3P/4P, tích hợp điều khiển từ xa công nghiệp (HBC / Telecrane) và chạy thử tải kiểm định an toàn.

Xem Hồ sơ Năng lực (PDF) của Maintech Vietnam tại:
https://maintechvn.com.vn/profile

Khi cần khảo sát hiện trường hoặc báo giá nhanh, Anh/Chị vui lòng liên hệ Hotline / Zalo 24/7: +84 918 458 399.

Trân trọng,
Công ty TNHH Maintech Vietnam`,
  },
  {
    id: "followup-all",
    label: "🤝 Chăm sóc Khách cũ (Mọi ngành)",
    targetTag: "ALL",
    targetName: "Tất cả ngành",
    subject:
      "[Maintech Vietnam] Thăm hỏi tình trạng thiết bị & Lịch bảo trì định kỳ cho {{TEN_CONG_TY}}",
    body: `Kính gửi {{NGUOI_LIEN_HE}} – {{TEN_CONG_TY}},

Maintech Vietnam xin cảm ơn Quý Công ty đã tin tưởng và hợp tác cùng chúng tôi trong thời gian qua.

Nhằm đảm bảo hệ thống thiết bị của {{TEN_CONG_TY}} luôn vận hành ổn định, an toàn và không gián đoạn sản xuất, đội ngũ kỹ sư Maintech luôn sẵn sàng hỗ trợ khảo sát định kỳ, dự trù vật tư phụ tùng OEM và ứng cứu sự cố 24/7.

Nếu Quý Công ty cần kiểm tra hoặc báo giá hạng mục kỹ thuật nào sắp tới, Anh/Chị chỉ cần phản hồi email này hoặc nhắn Zalo 0918 458 399 để kỹ sư trưởng hỗ trợ ngay.

Trân trọng,
Công ty TNHH Maintech Vietnam`,
  },
];

export default function CrmEmailModal({
  customers,
  initialSelectedIds,
  onClose,
  onDone,
}: {
  customers: CustomerDTO[];
  initialSelectedIds: number[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<number[]>(initialSelectedIds);
  const [industryTab, setIndustryTab] = useState<TemplateIndustryTag>("ALL");
  const [activeTemplateId, setActiveTemplateId] = useState<string>("port-crane");
  const [subject, setSubject] = useState(EMAIL_TEMPLATES[0].subject);
  const [content, setContent] = useState(EMAIL_TEMPLATES[0].body);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [senderEmail, setSenderEmail] = useState("maintechvietnam@gmail.com");
  const [sending, setSending] = useState(false);
  const [logging, setLogging] = useState(false);
  const [editorTab, setEditorTab] = useState<"edit" | "preview">("edit");

  useEffect(() => {
    fetch("/api/admin/crm/email")
      .then((r) => r.json())
      .then((d) => {
        setSmtpConfigured(Boolean(d?.smtpConfigured));
        if (d?.senderEmail) setSenderEmail(d.senderEmail);
      })
      .catch(() => {});
  }, []);

  const visibleCustomers = useMemo(() => {
    if (industryTab === "ALL") return customers;
    return customers.filter((c) => classifyCustomerIndustry(c.industry) === industryTab);
  }, [customers, industryTab]);

  const selectedCustomers = useMemo(
    () => customers.filter((c) => selectedIds.includes(c.id)),
    [customers, selectedIds]
  );

  const activeTemplate =
    EMAIL_TEMPLATES.find((t) => t.id === activeTemplateId) || EMAIL_TEMPLATES[0];

  // Detect wrong-industry recipients to prevent sending crane email to F&B or vice versa
  const mismatchedCustomers = useMemo(() => {
    if (activeTemplate.targetTag === "ALL") return [];
    return selectedCustomers.filter(
      (c) => classifyCustomerIndustry(c.industry) !== activeTemplate.targetTag
    );
  }, [selectedCustomers, activeTemplate]);

  const removeMismatchedCustomers = () => {
    const mismatchIds = new Set(mismatchedCustomers.map((c) => c.id));
    setSelectedIds((prev) => prev.filter((id) => !mismatchIds.has(id)));
    toast.success(`Đã bỏ chọn ${mismatchedCustomers.length} khách khác ngành!`);
  };

  // Detect recently emailed customers (< 90 days) to prevent spamming
  const recentlySentCustomers = useMemo(() => {
    return selectedCustomers.filter((c) => {
      const parsed = parseCustomerNotes(c.notes);
      return getEmailCooldownStatus(parsed.meta.emailLogs).status === "cooldown";
    });
  }, [selectedCustomers]);

  const removeRecentlySentCustomers = () => {
    const recentIds = new Set(recentlySentCustomers.map((c) => c.id));
    setSelectedIds((prev) => prev.filter((id) => !recentIds.has(id)));
    toast.success(
      `Đã bỏ chọn ${recentlySentCustomers.length} khách vừa gửi trong ${EMAIL_COOLDOWN_DAYS} ngày!`
    );
  };

  const previewTarget = selectedCustomers[0] || visibleCustomers[0] || customers[0] || null;
  const previewHtml = useMemo(
    () =>
      buildRichEmailHtml({
        companyName: previewTarget?.companyName || "Cảng Tân Cảng Cát Lái",
        contactPerson: previewTarget?.contactPerson || "Quý Anh/Chị Phòng Kỹ thuật",
        content,
        campaignTag: previewTarget?.code || previewTarget?.companyName || "maintech",
      }),
    [previewTarget, content]
  );

  const handleCopyRichHtml = async () => {
    const company = previewTarget?.companyName || "Quý Công ty";
    const contact = previewTarget?.contactPerson || "Quý Anh/Chị";
    const plainText = content
      .replace(/\{\{TEN_CONG_TY\}\}/g, company)
      .replace(/\{\{NGUOI_LIEN_HE\}\}/g, contact);
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const htmlBlob = new Blob([previewHtml], { type: "text/html" });
        const textBlob = new Blob([plainText], { type: "text/plain" });
        await navigator.clipboard.write([
          new ClipboardItem({ "text/html": htmlBlob, "text/plain": textBlob }),
        ]);
        toast.success(
          "Đã copy giao diện Email đẹp! Qua Gmail / Webmail bấm Ctrl+V là hiện đủ khung màu & nút bấm."
        );
      } else {
        await navigator.clipboard.writeText(plainText);
        toast.success("Đã copy nội dung Email!");
      }
    } catch {
      toast.error("Trình duyệt không cho copy HTML tự động — hãy bôi đen bản xem trước để copy.");
    }
  };

  const toggleId = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllVisibleWithEmail = () => {
    const ids = visibleCustomers
      .filter((c) => {
        if (!c.email || !c.email.includes("@")) return false;
        const parsed = parseCustomerNotes(c.notes);
        return getEmailCooldownStatus(parsed.meta.emailLogs).status !== "cooldown";
      })
      .map((c) => c.id);
    setSelectedIds(ids);
    toast.success(`Đã chọn ${ids.length} khách có Email & đủ hạn gửi (chưa gửi hoặc ≥ 90 ngày).`);
  };

  const applyTemplate = (tpl: EmailTemplate) => {
    setActiveTemplateId(tpl.id);
    if (tpl.targetTag !== "ALL") {
      setIndustryTab(tpl.targetTag);
    }
    const single = selectedCustomers.length === 1 ? selectedCustomers[0] : null;
    const nextSubject = single
      ? tpl.subject.replace(/\{\{TEN_CONG_TY\}\}/g, single.companyName)
      : tpl.subject.replace(/\s*cho \{\{TEN_CONG_TY\}\}/g, "");
    setSubject(nextSubject);
    setContent(tpl.body);
  };

  const handleSendSmtp = async () => {
    if (selectedIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 khách hàng!");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/admin/crm/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "SMTP",
          customerIds: selectedIds,
          subject,
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể gửi Email từ ERP!");
        return;
      }
      toast.success(data.message || "Đã gửi Email thành công!");
      onDone();
      onClose();
    } catch {
      toast.error("Lỗi kết nối khi gửi Email!");
    } finally {
      setSending(false);
    }
  };

  const handleOpenGmailCompose = () => {
    const emails = selectedCustomers
      .map((c) => c.email?.trim())
      .filter((e): e is string => Boolean(e && e.includes("@")));

    if (emails.length === 0) {
      toast.error("Khách hàng đã chọn chưa có địa chỉ Email!");
      return;
    }

    const first = selectedCustomers[0];
    const resolvedBody =
      selectedCustomers.length === 1 && first
        ? content
            .replace(/\{\{TEN_CONG_TY\}\}/g, first.companyName)
            .replace(/\{\{NGUOI_LIEN_HE\}\}/g, first.contactPerson || "Quý Anh/Chị")
        : content
            .replace(/\{\{TEN_CONG_TY\}\}/g, "Quý Công ty")
            .replace(/\{\{NGUOI_LIEN_HE\}\}/g, "Quý Anh/Chị");

    const toParam = emails.length === 1 ? emails[0] : "";
    const bccParam = emails.length > 1 ? emails.join(",") : "";
    const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      toParam
    )}&bcc=${encodeURIComponent(bccParam)}&su=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(resolvedBody)}`;

    window.open(url, "_blank", "noopener,noreferrer");
    toast.success("Đã mở Gmail soạn sẵn (ẩn danh BCC)! Sau khi gửi xong hãy bấm 'Lưu nhật ký đã gửi'.");
  };

  const handleLogManualSend = async () => {
    if (selectedIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 khách hàng để ghi nhật ký!");
      return;
    }
    setLogging(true);
    try {
      const res = await fetch("/api/admin/crm/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "LOG_ONLY",
          customerIds: selectedIds,
          subject,
          content,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể lưu nhật ký!");
        return;
      }
      toast.success(data.message || "Đã lưu nhật ký gửi Email vào CRM!");
      onDone();
      onClose();
    } catch {
      toast.error("Lỗi kết nối khi lưu nhật ký!");
    } finally {
      setLogging(false);
    }
  };

  const singleCustomerLogs = useMemo(() => {
    if (selectedCustomers.length !== 1) return [];
    return parseCustomerNotes(selectedCustomers[0].notes).meta.emailLogs;
  }, [selectedCustomers]);

  const counts = useMemo(
    () => ({
      ALL: customers.length,
      PORT: customers.filter((c) => classifyCustomerIndustry(c.industry) === "PORT").length,
      FB: customers.filter((c) => classifyCustomerIndustry(c.industry) === "FB").length,
      HEAVY: customers.filter((c) => classifyCustomerIndustry(c.industry) === "HEAVY").length,
    }),
    [customers]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Mail size={18} className="text-sky-400" />
            <div>
              <h2 className="text-base font-bold">
                Gửi Email Chăm sóc &amp; Quảng bá theo Từng Ngành B2B
              </h2>
              <p className="text-[11px] text-slate-300">
                Tách riêng Cảng biển / F&amp;B / Cầu trục công nghiệp + tự động cảnh báo nếu chọn nhầm ngành
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Left: Industry Filter + Recipients */}
          <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <Filter size={12} /> Lọc danh sách theo ngành:
            </div>
            <div className="mb-3 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "ALL", label: `Tất cả (${counts.ALL})` },
                  { id: "PORT", label: `🚢 Cảng (${counts.PORT})` },
                  { id: "FB", label: `🏭 F&B (${counts.FB})` },
                  { id: "HEAVY", label: `🏗️ Cầu trục (${counts.HEAVY})` },
                ] as { id: TemplateIndustryTag; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setIndustryTab(tab.id)}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    industryTab === tab.id
                      ? "bg-[#0B1221] text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-sky-400"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <span className="text-xs font-bold text-slate-800">
                Đã chọn: {selectedIds.length}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={selectAllVisibleWithEmail}
                  className="text-[11px] font-bold text-sky-700 hover:underline"
                >
                  Chọn cả mục này ({visibleCustomers.filter((c) => c.email?.includes("@")).length})
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-[11px] font-semibold text-slate-500 hover:underline"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            <div className="mt-2.5 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
              {visibleCustomers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-[11px] text-slate-500">
                  Chưa có khách hàng nào thuộc ngành này.
                </div>
              ) : (
                visibleCustomers.map((c) => {
                  const checked = selectedIds.includes(c.id);
                  const hasEmail = Boolean(c.email && c.email.includes("@"));
                  const parsed = parseCustomerNotes(c.notes);
                  const totalCoop = (c.contractCount || 0) + parsed.meta.pastCoopCount;
                  const cooldown = getEmailCooldownStatus(parsed.meta.emailLogs);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleId(c.id)}
                      className={`flex w-full items-start gap-2 rounded-lg border p-2 text-left transition ${
                        checked
                          ? "border-sky-400 bg-sky-50"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      {checked ? (
                        <CheckSquare size={15} className="mt-0.5 shrink-0 text-sky-600" />
                      ) : (
                        <Square size={15} className="mt-0.5 shrink-0 text-slate-400" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {c.companyName}
                        </div>
                        <div className="truncate text-[10px] font-medium text-slate-500">
                          {c.industry}
                        </div>
                        <div className="truncate text-[11px] text-slate-600">
                          {hasEmail ? c.email : "⚠️ Chưa có Email"}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {totalCoop > 0 && (
                            <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              Đã hợp tác {totalCoop} lần
                            </span>
                          )}
                          {cooldown.status === "cooldown" && cooldown.lastDate && (
                            <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              ⏳ Đã gửi {cooldown.lastDate.toLocaleDateString("vi-VN")} (chờ {cooldown.daysRemaining} ngày)
                            </span>
                          )}
                          {cooldown.status === "due" && cooldown.lastDate && (
                            <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              ✅ Đến hạn gửi lại (≥ 3 tháng)
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* SMTP Status */}
            <div
              className={`mt-3 rounded-lg border p-2.5 text-[11px] ${
                smtpConfigured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {smtpConfigured ? (
                <span>
                  <b>SMTP sẵn sàng:</b> Gửi trực tiếp từ <b>{senderEmail}</b>
                </span>
              ) : (
                <span>
                  <b>Chưa gắn SMTP (.env):</b> Dùng nút <b>Mở Gmail soạn sẵn</b> để gửi 1 lần (ẩn danh BCC) và bấm lưu nhật ký!
                </span>
              )}
            </div>
          </div>

          {/* Right: Templates + Anti-Mistake Guard + Composer */}
          <div className="space-y-4">
            {/* Wrong-Industry Safety Warning */}
            {mismatchedCustomers.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-extrabold text-rose-800">
                      Cảnh báo có thể gửi nhầm ngành!
                    </p>
                    <p className="mt-0.5 text-[11px] text-rose-700">
                      Bạn đang dùng mẫu <b>{activeTemplate.targetName}</b>, nhưng trong danh sách đang tick có{" "}
                      <b>{mismatchedCustomers.length} khách thuộc ngành khác</b> (
                      {mismatchedCustomers
                        .slice(0, 2)
                        .map((c) => c.companyName)
                        .join(", ")}
                      {mismatchedCustomers.length > 2 ? "..." : ""}).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeMismatchedCustomers}
                  className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                >
                  Bỏ tick {mismatchedCustomers.length} khách khác ngành
                </button>
              </div>
            )}

            {/* 90-Day Anti-Spam Cooldown Warning */}
            {recentlySentCustomers.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-extrabold text-amber-900">
                      Cảnh báo chống gửi trùng (Chu kỳ {EMAIL_COOLDOWN_DAYS} ngày / 3 tháng)!
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-800">
                      Có <b>{recentlySentCustomers.length} khách hàng vừa được gửi Email trong 90 ngày qua</b> (
                      {recentlySentCustomers
                        .slice(0, 2)
                        .map((c) => c.companyName)
                        .join(", ")}
                      {recentlySentCustomers.length > 2 ? "..." : ""}). Nên đợi đủ 3 tháng mới gửi lại để tránh bị đánh Spam.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeRecentlySentCustomers}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700"
                >
                  Bỏ {recentlySentCustomers.length} khách mới gửi (&lt; 90 ngày)
                </button>
              </div>
            )}

            {/* Template Buttons */}
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Sparkles size={13} className="text-[#C8102E]" />
                Chọn mẫu Email theo đúng nhóm ngành (tự lọc &amp; kiểm tra chống gửi nhầm):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {EMAIL_TEMPLATES.map((tpl) => {
                  const isActive = tpl.id === activeTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        isActive
                          ? "border-[#C8102E] bg-[#C8102E] text-white shadow-2xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#C8102E] hover:bg-rose-50 hover:text-[#C8102E]"
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tiêu đề Email *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-[#C8102E]"
              />
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setEditorTab("edit")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                      editorTab === "edit"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Pencil size={12} /> Soạn nội dung
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab("preview")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-bold transition ${
                      editorTab === "preview"
                        ? "bg-[#071b49] text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Eye size={12} /> Xem trước giao diện Email thật
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyRichHtml}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100"
                >
                  <Copy size={12} /> Copy giao diện đẹp (dán Gmail)
                </button>
              </div>

              {editorTab === "edit" ? (
                <>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Nội dung Email
                    </label>
                    <span className="text-[10px] text-slate-400">
                      Tự thay: <code>{"{{TEN_CONG_TY}}"}</code>, <code>{"{{NGUOI_LIEN_HE}}"}</code>
                    </span>
                  </div>
                  <textarea
                    rows={9}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-800 outline-none focus:border-[#C8102E]"
                  />
                </>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-600">
                    <span>
                      Xem trước cho: <b className="text-slate-900">{previewTarget?.companyName || "Khách mẫu"}</b>
                    </span>
                    <span className="font-semibold text-emerald-700">Giao diện HTML chuẩn Gmail / Outlook</span>
                  </div>
                  <div
                    className="max-h-[360px] overflow-y-auto p-2"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                </div>
              )}
            </div>

            {/* History Log if 1 customer selected */}
            {singleCustomerLogs.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
                  <Clock size={12} /> Lịch sử gửi Email gần đây ({singleCustomerLogs.length})
                </p>
                <div className="max-h-24 space-y-1 overflow-y-auto text-[11px]">
                  {singleCustomerLogs.slice(0, 5).map((log, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 text-slate-600">
                      <span className="truncate font-medium">• {log.subject}</span>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {new Date(log.date).toLocaleDateString("vi-VN")} (
                        {log.mode === "ERP_SMTP" ? "ERP" : "Gmail tay"})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Đóng
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenGmailCompose}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100"
            >
              <ExternalLink size={14} /> Mở Gmail soạn sẵn ({selectedIds.length})
            </button>

            <button
              type="button"
              disabled={logging || selectedIds.length === 0}
              onClick={handleLogManualSend}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              {logging ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              Đánh dấu Đã gửi &amp; Lưu nhật ký
            </button>

            <button
              type="button"
              disabled={sending || selectedIds.length === 0}
              onClick={handleSendSmtp}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#a60d26] disabled:opacity-50"
            >
              {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              Gửi trực tiếp từ ERP ({selectedIds.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
