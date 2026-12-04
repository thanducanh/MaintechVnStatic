// 📍 File: src/lib/crm-meta.ts
// Lưu trữ số lần đã hợp tác lịch sử, ghi chú hợp tác & nhật ký gửi email chăm sóc ngay trong Customer.notes (zero-migration)

export interface CrmEmailLog {
  date: string;
  subject: string;
  mode: "ERP_SMTP" | "MANUAL_GMAIL";
  actor: string;
}

export interface CustomerCoopMeta {
  pastCoopCount: number;
  coopNote: string;
  emailLogs: CrmEmailLog[];
}

const META_REGEX = /\n?<!--CRM_META:([\s\S]*?)-->\s*$/;

export function parseCustomerNotes(rawNotes: string | null | undefined): {
  cleanNotes: string;
  meta: CustomerCoopMeta;
} {
  const emptyMeta: CustomerCoopMeta = {
    pastCoopCount: 0,
    coopNote: "",
    emailLogs: [],
  };
  if (!rawNotes) return { cleanNotes: "", meta: emptyMeta };

  const match = rawNotes.match(META_REGEX);
  if (!match) {
    return { cleanNotes: rawNotes.trim(), meta: emptyMeta };
  }

  const cleanNotes = rawNotes.replace(META_REGEX, "").trim();
  try {
    const parsed = JSON.parse(match[1]);
    return {
      cleanNotes,
      meta: {
        pastCoopCount: Math.max(0, Number(parsed?.pastCoopCount) || 0),
        coopNote: typeof parsed?.coopNote === "string" ? parsed.coopNote : "",
        emailLogs: Array.isArray(parsed?.emailLogs) ? parsed.emailLogs : [],
      },
    };
  } catch {
    return { cleanNotes, meta: emptyMeta };
  }
}

export function serializeCustomerNotes(
  cleanNotes: string,
  meta: CustomerCoopMeta
): string | null {
  const trimmed = (cleanNotes || "").trim();
  const hasMeta =
    (meta.pastCoopCount || 0) > 0 ||
    Boolean(meta.coopNote?.trim()) ||
    (Array.isArray(meta.emailLogs) && meta.emailLogs.length > 0);

  if (!hasMeta) return trimmed || null;

  const compact: CustomerCoopMeta = {
    pastCoopCount: Math.max(0, Number(meta.pastCoopCount) || 0),
    coopNote: (meta.coopNote || "").trim(),
    emailLogs: Array.isArray(meta.emailLogs) ? meta.emailLogs.slice(0, 30) : [],
  };

  const marker = `<!--CRM_META:${JSON.stringify(compact)}-->`;
  return trimmed ? `${trimmed}\n${marker}` : marker;
}
