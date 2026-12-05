// 📍 File: src/lib/crm-meta.ts
// Lưu trữ số lần đã hợp tác lịch sử, ghi chú hợp tác & nhật ký gửi email chăm sóc ngay trong Customer.notes (zero-migration)

export interface CrmEmailLog {
  date: string;
  subject: string;
  mode: "ERP_SMTP" | "MANUAL_GMAIL";
  actor: string;
}

export interface CrmExtraContact {
  name: string;
  phone: string;
  email: string;
}

export interface CustomerCoopMeta {
  pastCoopCount: number;
  coopNote: string;
  emailLogs: CrmEmailLog[];
  extraContacts?: CrmExtraContact[];
}

const META_REGEX = /\n?<!--CRM_META:([\s\S]*?)-->\s*$/;

function sanitizeExtraContacts(raw: unknown): CrmExtraContact[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => ({
      name: typeof item?.name === "string" ? item.name.trim() : "",
      phone: typeof item?.phone === "string" ? item.phone.trim() : "",
      email: typeof item?.email === "string" ? item.email.trim() : "",
    }))
    .filter((item) => item.name || item.phone || item.email);
}

export function parseCustomerNotes(rawNotes: string | null | undefined): {
  cleanNotes: string;
  meta: CustomerCoopMeta;
} {
  const emptyMeta: CustomerCoopMeta = {
    pastCoopCount: 0,
    coopNote: "",
    emailLogs: [],
    extraContacts: [],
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
        extraContacts: sanitizeExtraContacts(parsed?.extraContacts),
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
  const extraContacts = sanitizeExtraContacts(meta.extraContacts);
  const hasMeta =
    (meta.pastCoopCount || 0) > 0 ||
    Boolean(meta.coopNote?.trim()) ||
    (Array.isArray(meta.emailLogs) && meta.emailLogs.length > 0) ||
    extraContacts.length > 0;

  if (!hasMeta) return trimmed || null;

  const compact: CustomerCoopMeta = {
    pastCoopCount: Math.max(0, Number(meta.pastCoopCount) || 0),
    coopNote: (meta.coopNote || "").trim(),
    emailLogs: Array.isArray(meta.emailLogs) ? meta.emailLogs.slice(0, 30) : [],
    ...(extraContacts.length > 0 ? { extraContacts } : {}),
  };

  const marker = `<!--CRM_META:${JSON.stringify(compact)}-->`;
  return trimmed ? `${trimmed}\n${marker}` : marker;
}
