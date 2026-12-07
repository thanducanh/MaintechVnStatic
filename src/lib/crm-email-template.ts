// 📍 File: src/lib/crm-email-template.ts
import type { CrmEmailLog } from "@/lib/crm-meta";

export const EMAIL_COOLDOWN_DAYS = 90; // Chu kỳ 3 tháng (90 ngày) tránh spam B2B

export interface EmailCooldownStatus {
  status: "never" | "cooldown" | "due";
  lastDate: Date | null;
  daysSince: number | null;
  daysRemaining: number;
  nextEligibleDate: Date | null;
}

export function getEmailCooldownStatus(
  emailLogs: CrmEmailLog[] | undefined,
  cooldownDays = EMAIL_COOLDOWN_DAYS
): EmailCooldownStatus {
  if (!Array.isArray(emailLogs) || emailLogs.length === 0) {
    return {
      status: "never",
      lastDate: null,
      daysSince: null,
      daysRemaining: 0,
      nextEligibleDate: null,
    };
  }

  const latestRaw = emailLogs[0]?.date;
  const lastDate = latestRaw ? new Date(latestRaw) : null;
  if (!lastDate || Number.isNaN(lastDate.getTime())) {
    return {
      status: "never",
      lastDate: null,
      daysSince: null,
      daysRemaining: 0,
      nextEligibleDate: null,
    };
  }

  const diffMs = Date.now() - lastDate.getTime();
  const daysSince = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(0, cooldownDays - daysSince);
  const nextEligibleDate = new Date(
    lastDate.getTime() + cooldownDays * 24 * 60 * 60 * 1000
  );

  return {
    status: daysRemaining > 0 ? "cooldown" : "due",
    lastDate,
    daysSince,
    daysRemaining,
    nextEligibleDate,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugifyTag(input: string): string {
  return (input || "maintech")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "b2b";
}

export function buildRichEmailHtml(params: {
  companyName: string;
  contactPerson?: string | null;
  content: string;
  campaignTag?: string;
}): string {
  const company = params.companyName || "Quý Công ty";
  const contact = params.contactPerson || "Quý Anh/Chị";
  const utmCampaign = slugifyTag(params.campaignTag || company);

  const personalized = (params.content || "")
    .replace(/\{\{TEN_CONG_TY\}\}/g, company)
    .replace(/\{\{NGUOI_LIEN_HE\}\}/g, contact);

  const lines = personalized.split(/\r?\n/);
  const htmlBlocks: string[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    const rows = bulletBuffer
      .map(
        (b) => `
        <tr>
          <td style="padding:7px 10px 7px 0;vertical-align:top;width:16px;color:#C8102E;font-weight:bold;font-size:15px;line-height:1.4;">&#9679;</td>
          <td style="padding:7px 0;vertical-align:top;color:#1e293b;font-size:14px;line-height:1.6;">${escapeHtml(b)}</td>
        </tr>`
      )
      .join("");
    htmlBlocks.push(`
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:12px 0 16px 0;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #C8102E;border-radius:8px;">
        <tr><td style="padding:10px 16px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">${rows}</table>
        </td></tr>
      </table>`);
    bulletBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      continue;
    }
    if (/^[•\-*]\s+/.test(line)) {
      bulletBuffer.push(line.replace(/^[•\-*]\s+/, ""));
    } else {
      flushBullets();
      const isGreeting = /^kính gửi|^kính chào/i.test(line);
      const isUrlOnly = /^https?:\/\/\S+$/i.test(line);
      if (isUrlOnly) {
        htmlBlocks.push(
          `<p style="margin:8px 0 12px 0;font-size:14px;"><a href="${escapeHtml(line)}" style="color:#0055A5;font-weight:bold;text-decoration:underline;">${escapeHtml(line)}</a></p>`
        );
      } else {
        htmlBlocks.push(
          `<p style="margin:0 0 12px 0;font-size:14px;line-height:1.7;color:${isGreeting ? "#071b49" : "#1e293b"};font-weight:${isGreeting ? "700" : "400"};">${escapeHtml(line)}</p>`
        );
      }
    }
  }
  flushBullets();

  const profileUrl = `https://www.maintechvn.com.vn/profile?utm_source=email&utm_campaign=${utmCampaign}`;
  const webUrl = `https://www.maintechvn.com.vn/?utm_source=email&utm_campaign=${utmCampaign}`;

  return `
<div style="margin:0;padding:20px 12px;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
    <!-- TOP NAVY HEADER -->
    <tr>
      <td style="background-color:#071b49;padding:24px 28px 20px 28px;border-bottom:4px solid #C8102E;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tr>
            <td>
              <div style="font-size:22px;font-weight:900;letter-spacing:0.6px;line-height:1.2;">
                <span style="color:#ff3b5c;">MAIN</span><span style="color:#60a5fa;">TECH</span>
                <span style="color:#ffffff;"> VIETNAM</span>
              </div>
              <div style="margin-top:6px;font-size:12px;color:#cbd5e1;letter-spacing:0.3px;">
                Giải pháp Kỹ thuật Thiết bị Cảng biển, Nâng hạ &amp; Nhà máy Công nghiệp
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding-top:14px;">
              <span style="display:inline-block;background-color:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#f8fafc;font-size:10px;font-weight:700;letter-spacing:0.8px;padding:4px 10px;border-radius:999px;">
                OEM: KALMAR &bull; GOTTWALD &bull; BROMMA &bull; PAT-KR&Uuml;GER &bull; H&Auml;NEL
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- EMAIL BODY -->
    <tr>
      <td style="padding:26px 28px 10px 28px;">
        ${htmlBlocks.join("\n")}
      </td>
    </tr>

    <!-- 3 KEY METRICS STRIP -->
    <tr>
      <td style="padding:6px 28px 18px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#071b49;border-radius:10px;overflow:hidden;">
          <tr>
            <td width="33%" style="padding:14px 10px;text-align:center;border-right:1px solid rgba(255,255,255,0.12);">
              <div style="font-size:18px;font-weight:900;color:#ff4d6d;">20+ NĂM</div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">Kinh nghiệm đội ngũ</div>
            </td>
            <td width="34%" style="padding:14px 10px;text-align:center;border-right:1px solid rgba(255,255,255,0.12);">
              <div style="font-size:18px;font-weight:900;color:#ffffff;">24/7</div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">Ứng cứu sự cố nhanh</div>
            </td>
            <td width="33%" style="padding:14px 10px;text-align:center;">
              <div style="font-size:18px;font-weight:900;color:#60a5fa;">CO / CQ</div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">Phụ tùng chính hãng</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- CTA BUTTONS -->
    <tr>
      <td style="padding:4px 28px 26px 28px;text-align:center;">
        <a href="${profileUrl}" target="_blank" style="display:inline-block;background-color:#C8102E;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:6px;margin:4px 6px;">
          Xem &amp; Tải Hồ sơ Năng lực (PDF)
        </a>
        <a href="${webUrl}" target="_blank" style="display:inline-block;background-color:#ffffff;color:#071b49;border:1.5px solid #071b49;font-size:13px;font-weight:700;text-decoration:none;padding:11px 20px;border-radius:6px;margin:4px 6px;">
          Truy cập Website Maintech
        </a>
      </td>
    </tr>

    <!-- CORPORATE FOOTER -->
    <tr>
      <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;font-size:12px;color:#475569;line-height:1.65;">
        <div style="font-weight:800;color:#071b49;font-size:13px;">CÔNG TY TNHH MAINTECH VIETNAM <span style="font-weight:600;color:#64748b;">(MST: 3702888448)</span></div>
        <div>Hotline / Zalo 24/7: <a href="tel:+84918458399" style="color:#C8102E;font-weight:700;text-decoration:none;">+84 918 458 399</a> &bull; Email: <a href="mailto:maintechvietnam@gmail.com" style="color:#0055A5;text-decoration:none;">maintechvietnam@gmail.com</a></div>
        <div>Website: <a href="${webUrl}" style="color:#0055A5;text-decoration:none;">https://www.maintechvn.com.vn</a> &bull; Trụ sở: TP. Thuận An, Tỉnh Bình Dương, Việt Nam</div>
      </td>
    </tr>
  </table>
</div>`.trim();
}
