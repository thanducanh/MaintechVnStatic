import { getSession } from "@/actions/auth";
import { redirect } from "next/navigation";
import TrainingHubClient from "./TrainingHubClient";

export const metadata = {
  title: "Cẩm nang & Training Nội bộ | Maintech Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminTrainingPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const u = session.user;
  const isExecutive =
    u?.username === "admin" || u?.role === "SUPER_ADMIN" || u?.role === "MANAGER";

  if (!isExecutive) {
    redirect("/admin");
  }

  return <TrainingHubClient />;
}
