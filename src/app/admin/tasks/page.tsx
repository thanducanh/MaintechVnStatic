import { redirect } from "next/navigation";
import { getSession } from "@/actions/auth";
import { prisma } from "@/lib/prisma";
import TasksManagerClient, { TaskDTO, TaskUserDTO } from "./TasksManagerClient";

export const dynamic = "force-dynamic";

function safeParseImages(json?: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && x.length > 0) : [];
  } catch {
    return [];
  }
}

export default async function AdminTasksPage() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/admin/login");
  }

  const u = session.user;
  const isManager =
    u.username === "admin" || u.role === "SUPER_ADMIN" || u.role === "MANAGER";
  const currentUserId = Number(u.id || 0);
  const currentUsername = String(u.username || "");

  const whereClause = isManager
    ? {}
    : {
        OR: [
          ...(currentUserId > 0 ? [{ assigneeId: currentUserId }] : []),
          { assigneeUsername: currentUsername },
        ],
      };

  const [rawTasks, rawUsers] = await Promise.all([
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

  const initialTasks: TaskDTO[] = rawTasks.map((t) => ({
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
  }));

  const users: TaskUserDTO[] = rawUsers.map((usr) => ({
    id: usr.id,
    username: usr.username,
    fullName: usr.fullName || usr.username,
    role: usr.role,
  }));

  return (
    <TasksManagerClient
      initialTasks={initialTasks}
      users={users}
      currentUser={{
        id: currentUserId,
        username: currentUsername,
        fullName: String(u.fullName || u.username || ""),
        role: String(u.role || "STAFF"),
        isManager,
      }}
    />
  );
}
