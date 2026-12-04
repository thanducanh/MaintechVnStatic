import type { Metadata, Viewport } from "next";
import AdminShell from "./AdminShell";
import { getSession } from "@/actions/auth";

export const metadata: Metadata = {
  title: "Maintech ERP | Quản trị nội bộ",
  description: "Hệ thống quản trị nội bộ Maintech Vietnam",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Maintech ERP",
  },
  icons: {
    icon: "/images/site-logo-maintech.png",
    apple: "/images/site-logo-maintech.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0B1221",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const currentUser = session?.user
    ? {
        username: String(session.user.username || "admin"),
        fullName: String(session.user.fullName || session.user.username || "Admin"),
        role: String(
          session.user.username === "admin"
            ? "SUPER_ADMIN"
            : session.user.role || "SUPER_ADMIN"
        ),
        permissions: String(
          session.user.username === "admin"
            ? "all"
            : session.user.permissions || "all"
        ),
      }
    : null;

  return <AdminShell currentUser={currentUser}>{children}</AdminShell>;
}
