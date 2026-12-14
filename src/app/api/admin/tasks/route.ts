import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/actions/auth";
import { revalidatePath } from "next/cache";
import { sendPushNotifications } from "@/lib/push-service";

function isManagerRole(session: any): boolean {
  const u = session?.user;
  if (!u) return false;
  return u.username === "admin" || u.role === "SUPER_ADMIN" || u.role === "MANAGER";
}

function safeParseImages(json?: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && x.length > 0) : [];
  } catch {
    return [];
  }
}

function serializeTask(t: any) {
  return {
    id: t.id,
    code: t.code,
    title: t.title,
    description: t.description || "",
    priority: t.priority,
    status: t.status,
    kpiPoints: Number(t.kpiPoints || 0),
    earnedKpiPoints: Number(t.earnedKpiPoints || 0),
    assignerId: t.assignerId,
    assignerUsername: t.assignerUsername || "",
    assignerName: t.assignerName,
    assigneeId: t.assigneeId,
    assigneeUsername: t.assigneeUsername,
    assigneeName: t.assigneeName,
    assignImages: safeParseImages(t.assignImagesJson),
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    acceptedAt: t.acceptedAt ? t.acceptedAt.toISOString() : null,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    resultNotes: t.resultNotes || "",
    resultImages: safeParseImages(t.resultImagesJson),
    isOnTime: t.isOnTime,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

async function generateTaskCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `CV-${year}-`;
  const latest = await prisma.workTask.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { id: "desc" },
    select: { code: true },
  });
  let seq = 1;
  if (latest?.code) {
    const parts = latest.code.split("-");
    const num = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(num)) seq = num + 1;
  }
  return `${prefix}${String(seq).padStart(3, "0")}`;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const manager = isManagerRole(session);
    const currentUserId = Number(session.user.id || 0);
    const currentUsername = String(session.user.username || "");

    const whereClause = manager
      ? {}
      : {
          OR: [
            ...(currentUserId > 0 ? [{ assigneeId: currentUserId }] : []),
            { assigneeUsername: currentUsername },
          ],
        };

    const [tasks, users] = await Promise.all([
      prisma.workTask.findMany({
        where: whereClause,
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.adminUser.findMany({
        where: { isActive: true },
        select: {
          id: true,
          username: true,
          fullName: true,
          role: true,
        },
        orderBy: { id: "asc" },
      }),
    ]);

    return NextResponse.json({
      success: true,
      tasks: tasks.map(serializeTask),
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName || u.username,
        role: u.role,
      })),
    });
  } catch (err: any) {
    console.error("GET /api/admin/tasks error:", err);
    return NextResponse.json({ error: "Không thể tải danh sách công việc" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    if (!isManagerRole(session)) {
      return NextResponse.json(
        { error: "Chỉ Ban Giám đốc / Quản lý mới có quyền tạo và giao công việc!" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const title = String(body.title || "").trim();
    const description = body.description ? String(body.description).trim() : null;
    const priority = ["Thấp", "Trung bình", "Cao", "Khẩn cấp"].includes(body.priority)
      ? body.priority
      : "Trung bình";
    const kpiPoints = Math.max(0, Math.min(1000, Number(body.kpiPoints ?? 10) || 10));
    const assigneeId = Number(body.assigneeId || 0);
    const dueDate = body.dueDate ? new Date(body.dueDate) : null;
    const assignImages = Array.isArray(body.assignImages)
      ? body.assignImages.filter((x: any) => typeof x === "string" && x.length > 0).slice(0, 6)
      : [];

    if (!title) {
      return NextResponse.json({ error: "Vui lòng nhập tiêu đề công việc!" }, { status: 400 });
    }
    if (!assigneeId) {
      return NextResponse.json({ error: "Vui lòng chọn nhân sự tiếp nhận!" }, { status: 400 });
    }

    const assignee = await prisma.adminUser.findUnique({
      where: { id: assigneeId },
      select: { id: true, username: true, fullName: true, isActive: true },
    });
    if (!assignee) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản nhân sự được giao!" }, { status: 404 });
    }

    const code = await generateTaskCode();
    const created = await prisma.workTask.create({
      data: {
        code,
        title,
        description,
        priority,
        status: "Mới giao",
        kpiPoints,
        earnedKpiPoints: 0,
        assignerId: session.user.id ? Number(session.user.id) : null,
        assignerUsername: String(session.user.username || ""),
        assignerName: String(session.user.fullName || session.user.username || "Ban Giám đốc"),
        assigneeId: assignee.id,
        assigneeUsername: assignee.username,
        assigneeName: assignee.fullName || assignee.username,
        assignImagesJson: assignImages.length > 0 ? JSON.stringify(assignImages) : null,
        dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null,
      },
    });

    // Fire real-time phone push to assigned staff
    sendPushNotifications(
      {
        title: `📋 Công việc mới (${created.code})`,
        body: `${created.assignerName} giao cho bạn: ${created.title} (+${created.kpiPoints}đ KPI)`,
        url: "/admin/tasks",
        tag: `task-${created.code}`,
      },
      { userId: created.assigneeId, username: created.assigneeUsername }
    ).catch(() => {});

    revalidatePath("/admin/tasks");
    return NextResponse.json({ success: true, task: serializeTask(created) });
  } catch (err: any) {
    console.error("POST /api/admin/tasks error:", err);
    return NextResponse.json({ error: err?.message || "Không thể tạo công việc" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json();
    const id = Number(body.id || 0);
    const action = String(body.action || "").trim();

    if (!id) {
      return NextResponse.json({ error: "Thiếu ID công việc!" }, { status: 400 });
    }

    const task = await prisma.workTask.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: "Không tìm thấy công việc!" }, { status: 404 });
    }

    const manager = isManagerRole(session);
    const isAssignee =
      (session.user.id && Number(session.user.id) === task.assigneeId) ||
      String(session.user.username || "") === task.assigneeUsername;

    // 1. Nhân sự tiếp nhận công việc -> Chốt thời gian tiếp nhận
    if (action === "accept") {
      if (!isAssignee && !manager) {
        return NextResponse.json({ error: "Bạn không phải người được giao công việc này!" }, { status: 403 });
      }
      if (task.status === "Hoàn thành") {
        return NextResponse.json({ error: "Công việc đã chốt hoàn thành, không thể thay đổi!" }, { status: 400 });
      }
      if (task.status === "Hủy") {
        return NextResponse.json({ error: "Công việc đã bị hủy!" }, { status: 400 });
      }

      const updated = await prisma.workTask.update({
        where: { id },
        data: {
          status: "Đang thực hiện",
          acceptedAt: task.acceptedAt || new Date(),
        },
      });
      revalidatePath("/admin/tasks");
      return NextResponse.json({ success: true, task: serializeTask(updated) });
    }

    // 2. Nhân sự ghi kết quả, hình ảnh & bấm Hoàn thành -> Chốt kết quả & tự động tính điểm KPI
    if (action === "complete") {
      if (!isAssignee && !manager) {
        return NextResponse.json({ error: "Bạn không phải người được giao công việc này!" }, { status: 403 });
      }
      if (task.status === "Hoàn thành") {
        return NextResponse.json({ error: "Công việc này đã được chốt hoàn thành trước đó!" }, { status: 400 });
      }
      if (task.status === "Hủy") {
        return NextResponse.json({ error: "Công việc đã bị hủy!" }, { status: 400 });
      }

      const resultNotes = String(body.resultNotes || "").trim();
      const resultImages = Array.isArray(body.resultImages)
        ? body.resultImages.filter((x: any) => typeof x === "string" && x.length > 0).slice(0, 6)
        : [];

      if (!resultNotes) {
        return NextResponse.json(
          { error: "Vui lòng nhập nội dung kết quả thực hiện trước khi chốt hoàn thành!" },
          { status: 400 }
        );
      }

      const now = new Date();
      const isOnTime = !task.dueDate || now.getTime() <= task.dueDate.getTime();
      const earnedKpiPoints = isOnTime
        ? Number(task.kpiPoints || 0)
        : Math.round(Number(task.kpiPoints || 0) * 0.7 * 10) / 10;

      const updated = await prisma.workTask.update({
        where: { id },
        data: {
          status: "Hoàn thành",
          acceptedAt: task.acceptedAt || now,
          completedAt: now,
          resultNotes,
          resultImagesJson: resultImages.length > 0 ? JSON.stringify(resultImages) : null,
          isOnTime,
          earnedKpiPoints,
        },
      });
      revalidatePath("/admin/tasks");
      return NextResponse.json({ success: true, task: serializeTask(updated) });
    }

    // 3. Ban Giám đốc chỉnh sửa / cập nhật / hủy công việc
    if (action === "update") {
      if (!manager) {
        return NextResponse.json({ error: "Chỉ Ban Giám đốc / Quản lý mới có quyền chỉnh sửa công việc!" }, { status: 403 });
      }
      const updateData: any = {};
      if (body.title !== undefined) updateData.title = String(body.title).trim() || task.title;
      if (body.description !== undefined) updateData.description = String(body.description || "").trim() || null;
      if (body.priority && ["Thấp", "Trung bình", "Cao", "Khẩn cấp"].includes(body.priority)) {
        updateData.priority = body.priority;
      }
      if (body.kpiPoints !== undefined) {
        const pts = Math.max(0, Math.min(1000, Number(body.kpiPoints) || 0));
        updateData.kpiPoints = pts;
        if (task.status === "Hoàn thành") {
          updateData.earnedKpiPoints = task.isOnTime === false ? Math.round(pts * 0.7 * 10) / 10 : pts;
        }
      }
      if (body.dueDate !== undefined) {
        if (!body.dueDate) {
          updateData.dueDate = null;
        } else {
          const d = new Date(body.dueDate);
          if (!Number.isNaN(d.getTime())) updateData.dueDate = d;
        }
      }
      if (body.assigneeId && Number(body.assigneeId) !== task.assigneeId) {
        const newAssignee = await prisma.adminUser.findUnique({
          where: { id: Number(body.assigneeId) },
          select: { id: true, username: true, fullName: true },
        });
        if (newAssignee) {
          updateData.assigneeId = newAssignee.id;
          updateData.assigneeUsername = newAssignee.username;
          updateData.assigneeName = newAssignee.fullName || newAssignee.username;
        }
      }
      if (Array.isArray(body.assignImages)) {
        const imgs = body.assignImages.filter((x: any) => typeof x === "string" && x.length > 0).slice(0, 6);
        updateData.assignImagesJson = imgs.length > 0 ? JSON.stringify(imgs) : null;
      }
      if (body.status && ["Mới giao", "Đang thực hiện", "Hủy"].includes(body.status)) {
        updateData.status = body.status;
        if (body.status !== "Hoàn thành") {
          updateData.completedAt = null;
          updateData.isOnTime = null;
          updateData.earnedKpiPoints = 0;
        }
      }

      const updated = await prisma.workTask.update({
        where: { id },
        data: updateData,
      });
      revalidatePath("/admin/tasks");
      return NextResponse.json({ success: true, task: serializeTask(updated) });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ!" }, { status: 400 });
  } catch (err: any) {
    console.error("PATCH /api/admin/tasks error:", err);
    return NextResponse.json({ error: err?.message || "Không thể cập nhật công việc" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user || !isManagerRole(session)) {
      return NextResponse.json(
        { error: "Chỉ Ban Giám đốc / Quản lý mới có quyền xóa công việc!" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id") || 0);
    if (!id) {
      return NextResponse.json({ error: "Thiếu ID công việc!" }, { status: 400 });
    }

    await prisma.workTask.delete({ where: { id } });
    revalidatePath("/admin/tasks");
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/tasks error:", err);
    return NextResponse.json({ error: "Không thể xóa công việc" }, { status: 500 });
  }
}
