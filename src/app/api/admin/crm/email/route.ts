// 📍 File: src/app/api/admin/crm/email/route.ts
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";
import { parseCustomerNotes, serializeCustomerNotes, type CrmEmailLog } from "@/lib/crm-meta";

function getSmtpConfig() {
  const user = process.env.SMTP_USER || process.env.MAIL_USER || "";
  const pass = process.env.SMTP_PASS || process.env.MAIL_PASS || "";
  const host = process.env.SMTP_HOST || (user.endsWith("@gmail.com") ? "smtp.gmail.com" : "");
  const port = Number(process.env.SMTP_PORT || 587);
  const fromName = process.env.SMTP_FROM_NAME || "Maintech Vietnam";
  const configured = Boolean(user && pass && host);
  return { configured, host, port, user, pass, fromName };
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }
    const cfg = getSmtpConfig();
    return NextResponse.json({
      smtpConfigured: cfg.configured,
      senderEmail: cfg.user || "maintechvietnam@gmail.com",
    });
  } catch {
    return NextResponse.json({ smtpConfigured: false, senderEmail: "maintechvietnam@gmail.com" });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Phiên đăng nhập hết hạn!" }, { status: 401 });
    }

    const body = await req.json();
    const mode: "SMTP" | "LOG_ONLY" = body.mode === "SMTP" ? "SMTP" : "LOG_ONLY";
    const customerIds: number[] = Array.isArray(body.customerIds)
      ? body.customerIds.map((x: any) => Number(x)).filter((n: number) => Number.isFinite(n) && n > 0)
      : [];
    const subject = String(body.subject || "").trim();
    const content = String(body.content || "").trim();

    if (customerIds.length === 0) {
      return NextResponse.json({ error: "Vui lòng chọn ít nhất 1 khách hàng!" }, { status: 400 });
    }
    if (!subject) {
      return NextResponse.json({ error: "Vui lòng nhập Tiêu đề Email!" }, { status: 400 });
    }

    const customers = await prisma.customer.findMany({
      where: { id: { in: customerIds } },
    });

    if (customers.length === 0) {
      return NextResponse.json({ error: "Không tìm thấy khách hàng được chọn!" }, { status: 404 });
    }

    const actor = String((session as any)?.user?.username || "admin");
    const nowIso = new Date().toISOString();

    if (mode === "SMTP") {
      const cfg = getSmtpConfig();
      if (!cfg.configured) {
        return NextResponse.json(
          {
            code: "SMTP_NOT_CONFIGURED",
            error:
              "Hệ thống chưa cấu hình SMTP_USER / SMTP_PASS (Mật khẩu ứng dụng Gmail) trong file .env. Anh có thể bấm nút 'Mở Gmail soạn sẵn' để gửi tay và lưu nhật ký ngay!",
          },
          { status: 400 }
        );
      }

      const withEmail = customers.filter((c) => c.email && c.email.includes("@"));
      if (withEmail.length === 0) {
        return NextResponse.json(
          { error: "Các khách hàng được chọn chưa có địa chỉ Email hợp lệ!" },
          { status: 400 }
        );
      }

      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.port === 465,
        auth: { user: cfg.user, pass: cfg.pass },
      });

      let sentCount = 0;
      const failed: string[] = [];

      for (const cust of withEmail) {
        try {
          const personalized = content
            .replace(/\{\{TEN_CONG_TY\}\}/g, cust.companyName)
            .replace(/\{\{NGUOI_LIEN_HE\}\}/g, cust.contactPerson || "Quý Anh/Chị");

          const htmlBody = `
            <div style="font-family: Arial, Helvetica, sans-serif; color: #0f172a; line-height: 1.65; max-width: 640px;">
              <div style="border-bottom: 3px solid #C8102E; padding-bottom: 12px; margin-bottom: 18px;">
                <strong style="font-size: 18px; color: #C8102E;">MAINTECH VIETNAM</strong>
                <div style="font-size: 12px; color: #64748b;">Giải pháp Kỹ thuật Thiết bị Cảng biển, Nâng hạ &amp; Nhà máy Công nghiệp</div>
              </div>
              <div style="white-space: pre-wrap; font-size: 14px;">${personalized
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")}</div>
              <div style="margin-top: 24px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #475569;">
                <strong>CÔNG TY TNHH MAINTECH VIETNAM</strong> (MST: 3702888448)<br/>
                Hotline / Zalo 24/7: <strong>+84 918 458 399</strong> • Email: maintechvietnam@gmail.com<br/>
                Trụ sở: TP. Thuận An, Tỉnh Bình Dương, Việt Nam
              </div>
            </div>
          `;

          await transporter.sendMail({
            from: `"${cfg.fromName}" <${cfg.user}>`,
            to: cust.email!,
            subject,
            text: personalized,
            html: htmlBody,
          });

          const parsed = parseCustomerNotes(cust.notes);
          const nextLog: CrmEmailLog = {
            date: nowIso,
            subject,
            mode: "ERP_SMTP",
            actor,
          };
          const updatedNotes = serializeCustomerNotes(parsed.cleanNotes, {
            ...parsed.meta,
            emailLogs: [nextLog, ...parsed.meta.emailLogs],
          });

          await prisma.customer.update({
            where: { id: cust.id },
            data: { notes: updatedNotes },
          });
          sentCount += 1;
        } catch (err: any) {
          failed.push(`${cust.companyName}: ${err?.message || "Lỗi gửi"}`);
        }
      }

      revalidatePath("/admin/crm");
      return NextResponse.json({
        success: sentCount > 0,
        sentCount,
        failed,
        message:
          failed.length === 0
            ? `Đã gửi thành công ${sentCount} email và lưu vào nhật ký CRM!`
            : `Đã gửi ${sentCount} email, lỗi ${failed.length} email.`,
      });
    }

    // LOG_ONLY mode (after manual Gmail/Outlook send)
    for (const cust of customers) {
      const parsed = parseCustomerNotes(cust.notes);
      const nextLog: CrmEmailLog = {
        date: nowIso,
        subject,
        mode: "MANUAL_GMAIL",
        actor,
      };
      const updatedNotes = serializeCustomerNotes(parsed.cleanNotes, {
        ...parsed.meta,
        emailLogs: [nextLog, ...parsed.meta.emailLogs],
      });
      await prisma.customer.update({
        where: { id: cust.id },
        data: { notes: updatedNotes },
      });
    }

    revalidatePath("/admin/crm");
    return NextResponse.json({
      success: true,
      loggedCount: customers.length,
      message: `Đã ghi nhận nhật ký gửi Email cho ${customers.length} khách hàng!`,
    });
  } catch (err: any) {
    console.error("POST /api/admin/crm/email error:", err);
    return NextResponse.json({ error: err?.message || "Lỗi xử lý gửi Email!" }, { status: 500 });
  }
}
