"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Mail,
  Briefcase,
  Wallet,
  FileSignature,
  Users,
  Image as ImageIcon,
  ShieldCheck,
  Trash2,
  Globe,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Download,
  Smartphone,
  Monitor,
  PenTool,
  Wrench,
  BarChart3,
  ClipboardCheck,
} from "lucide-react";
import { SettingsDropdown } from "./SettingsDropdown";
import GlobalAlertBell from "./GlobalAlertBell";
import DbStatusMonitor from "./DbStatusMonitor";
import SystemUpdateOverlay from "./SystemUpdateOverlay";

export interface CurrentAdminUser {
  username: string;
  fullName: string;
  role: string;
  permissions: string;
}

interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  permKey: string;
  group: string;
  exact?: boolean;
  superAdminOnly?: boolean;
  managerOnly?: boolean;
  allUsers?: boolean;
}

const GROUP_ORDER = [
  "Điều hành",
  "Kinh doanh & CRM",
  "Tài chính & Pháp lý",
  "Nhân sự & Hệ thống",
];

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Tổng quan",
    description: "Biểu đồ thống kê & chỉ số vận hành (Chỉ Ban Giám đốc & Quản lý)",
    icon: LayoutDashboard,
    permKey: "dashboard",
    group: "Điều hành",
    exact: true,
    managerOnly: true,
  },
  {
    href: "/admin/approvals",
    label: "Trình ký & Duyệt",
    description: "Việc hiện tại cần Giám đốc đọc, duyệt & ký điện tử hợp đồng",
    icon: PenTool,
    permKey: "dashboard",
    group: "Điều hành",
    managerOnly: true,
  },
  {
    href: "/admin/tasks",
    label: "Công việc & KPI",
    description: "Giao việc, theo dõi tiếp nhận – hoàn thành & tính điểm KPI nhân sự",
    icon: ClipboardCheck,
    permKey: "tasks",
    group: "Điều hành",
    allUsers: true,
  },
  {
    href: "/admin/training",
    label: "Cẩm nang & Training",
    description: "Quy trình vận hành phòng ban & chiến lược (Nội bộ Ban Giám đốc)",
    icon: BookOpen,
    permKey: "training",
    group: "Điều hành",
    managerOnly: true,
  },
  {
    href: "/admin/messages",
    label: "Tin nhắn",
    description: "Yêu cầu liên hệ & báo giá từ khách hàng",
    icon: Mail,
    permKey: "messages",
    group: "Kinh doanh & CRM",
  },
  {
    href: "/admin/crm",
    label: "Khách hàng & HĐ",
    description: "Quản lý đối tác B2B, hợp đồng & lịch bảo trì định kỳ",
    icon: Briefcase,
    permKey: "crm",
    group: "Kinh doanh & CRM",
  },
  {
    href: "/admin/catalog",
    label: "Kho Kỹ thuật",
    description: "Danh mục thiết bị, mã phụ tùng OEM & định mức báo giá nội bộ",
    icon: Wrench,
    permKey: "crm",
    group: "Kinh doanh & CRM",
  },
  {
    href: "/admin/finance",
    label: "Tài chính",
    description: "Quản lý Thu – Chi dự án, dòng tiền & công nợ phải thu",
    icon: Wallet,
    permKey: "finance",
    group: "Tài chính & Pháp lý",
  },
  {
    href: "/admin/documents",
    label: "Giấy tờ & HĐ",
    description: "Kho giấy tờ bản gốc (S3) & soạn Hợp đồng Online",
    icon: FileSignature,
    permKey: "documents",
    group: "Tài chính & Pháp lý",
  },
  {
    href: "/admin/staff",
    label: "Nhân sự",
    description: "Hồ sơ nội bộ, chứng chỉ & đồng bộ trang chủ",
    icon: Users,
    permKey: "staff",
    group: "Nhân sự & Hệ thống",
  },
  {
    href: "/admin/media",
    label: "Kho Ảnh S3",
    description: "Quản lý hình ảnh trên Synology NAS S3",
    icon: ImageIcon,
    permKey: "media",
    group: "Nhân sự & Hệ thống",
  },
  {
    href: "/admin/users",
    label: "Tài khoản",
    description: "Cấp tài khoản đăng nhập & phân quyền nhân sự",
    icon: ShieldCheck,
    permKey: "users",
    group: "Nhân sự & Hệ thống",
    superAdminOnly: true,
  },
];

export default function AdminShell({
  children,
  currentUser,
}: {
  children: React.ReactNode;
  currentUser?: CurrentAdminUser | null;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [publicSiteUrl, setPublicSiteUrl] = useState("/");
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  // Executive persistent pending approvals reminder (badge + entry popup)
  const [execPending, setExecPending] = useState<{
    totalCount: number;
    docsCount: number;
    financeCount: number;
    items: { id: string; kind: string; title: string; meta: string }[];
  }>({ totalCount: 0, docsCount: 0, financeCount: 0, items: [] });
  const [showExecPopup, setShowExecPopup] = useState(false);

  useEffect(() => {
    const isExec =
      !currentUser ||
      currentUser.username === "admin" ||
      currentUser.role === "SUPER_ADMIN" ||
      currentUser.role === "MANAGER";
    if (!isExec || pathname === "/admin/login") return;

    let cancelled = false;
    fetch("/api/admin/alerts")
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || !data?.executivePending) return;
        const ep = data.executivePending;
        setExecPending(ep);
        if (ep.totalCount > 0 && pathname !== "/admin/approvals") {
          try {
            const dismissed = sessionStorage.getItem("maintech_exec_reminder_dismissed");
            if (!dismissed) {
              setShowExecPopup(true);
            }
          } catch {
            setShowExecPopup(true);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [pathname, currentUser]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("maintech_admin_sidebar_collapsed");
      if (saved === "1") setCollapsed(true);
      if (window.location.port === "3002") {
        setPublicSiteUrl(`${window.location.protocol}//${window.location.hostname}:3001/`);
      }
      const standalone =
        window.matchMedia?.("(display-mode: standalone)").matches ||
        (window.navigator as any)?.standalone === true;
      setIsStandalone(Boolean(standalone));

      // On temporary *.trycloudflare.com tunnels, unregister SW so Android Chrome never hangs
      // waiting for Google WebAPK minting server (3+ min spin). On real custom domains, register SW.
      const isQuickTunnel = window.location.hostname.endsWith(".trycloudflare.com");
      if ("serviceWorker" in navigator) {
        if (isQuickTunnel) {
          navigator.serviceWorker.getRegistrations().then((regs) => {
            regs.forEach((r) => r.unregister().catch(() => {}));
          }).catch(() => {});
        } else {
          navigator.serviceWorker.register("/sw.js").catch(() => {});
        }
      }
    } catch {}

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (!window.location.hostname.endsWith(".trycloudflare.com")) {
        setDeferredPrompt(e);
      }
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowInstallModal(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          setDeferredPrompt(null);
        }
        return;
      } catch {}
    }
    setShowInstallModal(true);
  };

  const handleDownloadDesktopShortcut = () => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/admin` : "http://100.95.186.46:3002/admin";
    const content = `[InternetShortcut]\r\nURL=${url}\r\nIconIndex=0\r\n`;
    const blob = new Blob([content], { type: "application/internet-shortcut" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Maintech-Admin-ERP.url";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("maintech_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const isSuperAdmin =
    !currentUser || currentUser.username === "admin" || currentUser.role === "SUPER_ADMIN";
  const isManagerOrAbove = isSuperAdmin || currentUser?.role === "MANAGER";
  const userPerms = (currentUser?.permissions || "all")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly) return isSuperAdmin;
    if (item.managerOnly) return isManagerOrAbove;
    if (item.allUsers) return true;
    if (isSuperAdmin || userPerms.includes("all")) return true;
    return userPerms.includes(item.permKey);
  });

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const currentNav = visibleNavItems.find((item) => isActive(item)) || NAV_ITEMS[0];

  const renderNavLinks = (isMobile = false) => {
    const showText = isMobile || !collapsed;
    const grouped = GROUP_ORDER.map((group) => ({
      group,
      items: visibleNavItems.filter((item) => item.group === group),
    })).filter((g) => g.items.length > 0);

    return (
      <nav className="flex-1 space-y-3 px-2.5 py-3 overflow-y-auto overflow-x-hidden">
        {grouped.map((section, sectionIdx) => (
          <div key={section.group} className="space-y-1">
            {showText ? (
              <div className="px-3 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {section.group}
              </div>
            ) : (
              sectionIdx > 0 && <div className="mx-2 my-2 border-t border-white/10" />
            )}
            {section.items.map((item) => {
              const active = isActive(item);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setMobileOpen(false)}
                  title={!showText ? item.label : undefined}
                  className={`group flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-all ${
                    active
                      ? "bg-[#C8102E] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  } ${showText ? "px-3" : "justify-center px-2"}`}
                >
                  <Icon
                    size={17}
                    className={`shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-white"}`}
                  />
                  {showText && <span className="truncate flex-1">{item.label}</span>}
                  {item.href === "/admin/approvals" && execPending.totalCount > 0 && (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                        active ? "bg-white text-[#C8102E]" : "bg-[#C8102E] text-white"
                      }`}
                    >
                      {execPending.totalCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    );
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      {/* Desktop & Tablet Sidebar (supports icon-only collapse) */}
      <aside
        className={`hidden md:flex flex-col bg-[#0B1221] text-white border-r border-slate-800/80 transition-all duration-200 shrink-0 ${
          collapsed ? "w-[68px]" : "w-56"
        }`}
      >
        {/* Brand */}
        <div className="flex h-14 items-center justify-between border-b border-white/10 px-3">
          <Link
            href="/admin"
            className={`flex items-center gap-2.5 min-w-0 ${collapsed ? "mx-auto" : ""}`}
            title="Maintech Admin CMS"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-xs">
              <img
                src="/images/site-logo-maintech.png"
                alt="Maintech"
                className="h-full w-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="truncate leading-tight">
                <div className="text-sm font-black tracking-tight">
                  <span className="text-[#ff3b5c]">MAIN</span>
                  <span className="text-[#38bdf8]">TECH</span>
                  <span className="text-white">VN</span>
                </div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Admin CMS
                </div>
              </div>
            )}
          </Link>
        </div>

        {/* Links */}
        {renderNavLinks(false)}

        {/* Sidebar Footer */}
        <div className="border-t border-white/10 p-2.5 space-y-1">
          <a
            href="https://clarity.microsoft.com/projects/view/zo8cm6vg5q/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "Phân tích hành vi khách (Microsoft Clarity)" : undefined}
            className={`flex items-center gap-3 rounded-lg py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${
              collapsed ? "justify-center px-2" : "px-3"
            }`}
          >
            <BarChart3 size={16} className="shrink-0 text-emerald-400" />
            {!collapsed && <span className="truncate">Phân tích Clarity ↗</span>}
          </a>
          <a
            href={publicSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "Mở Website Public (:3001)" : undefined}
            className={`flex items-center gap-3 rounded-lg py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${
              collapsed ? "justify-center px-2" : "px-3"
            }`}
          >
            <Globe size={16} className="shrink-0 text-sky-400" />
            {!collapsed && <span className="truncate">Mở Website ↗</span>}
          </a>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Mở rộng menu" : "Thu gọn thành icon"}
            className={`flex w-full items-center gap-3 rounded-lg py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/10 hover:text-white ${
              collapsed ? "justify-center px-2" : "px-3"
            }`}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            {!collapsed && <span className="truncate">Thu gọn menu</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-60 flex-col bg-[#0B1221] text-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white p-1">
                  <img
                    src="/images/site-logo-maintech.png"
                    alt="Maintech"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="text-sm font-black tracking-tight">
                  <span className="text-[#ff3b5c]">MAIN</span>
                  <span className="text-[#38bdf8]">TECH</span>
                  <span className="text-white">VN</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="border-t border-white/10 p-3 space-y-2">
              {!isStandalone && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleInstallApp();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg bg-[#C8102E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#a60d25]"
                >
                  <Download size={15} />
                  Tải / Cài App về máy
                </button>
              )}
              <a
                href="https://clarity.microsoft.com/projects/view/zo8cm6vg5q/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <BarChart3 size={15} className="text-emerald-400" />
                Phân tích Clarity ↗
              </a>
              <a
                href={publicSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <Globe size={15} className="text-sky-400" />
                Mở Website ↗
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* Right Column: Topbar + Main Content */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-white px-4 sm:px-5 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Mở menu"
            >
              <Menu size={20} />
            </button>
            {/* Desktop/Tablet collapse icon toggle right in topbar */}
            <button
              type="button"
              onClick={toggleCollapsed}
              title={collapsed ? "Mở rộng thanh menu" : "Thu gọn thanh menu thành icon"}
              className="hidden md:inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>

            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                {currentNav.label}
              </h1>
              <p className="hidden text-[11px] text-slate-500 sm:block truncate">
                {currentNav.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {currentUser && (
              <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-semibold">{currentUser.username}</span>
              </div>
            )}
            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallApp}
                title="Tải / Cài App Maintech ERP lên điện thoại hoặc máy tính"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <Download size={14} />
                <span className="hidden xs:inline sm:inline">Tải App</span>
              </button>
            )}
            <a
              href={publicSiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap"
            >
              <Globe size={14} />
              Xem Web
            </a>
            <GlobalAlertBell />
            <SettingsDropdown isManager={isManagerOrAbove} />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 pb-20 md:pb-5">
          <div className="mx-auto w-full max-w-[1600px]">
            <SystemUpdateOverlay isManager={isManagerOrAbove} />
            <DbStatusMonitor
              isExecutive={
                !currentUser ||
                currentUser.username === "admin" ||
                currentUser.role === "SUPER_ADMIN" ||
                currentUser.role === "MANAGER"
              }
            />
            {children}
          </div>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur-md px-1 py-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] md:hidden">
          {[
            { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, perm: "all", exact: true },
            { href: "/admin/finance", label: "Tài chính", icon: Wallet, perm: "finance" },
            { href: "/admin/staff", label: "Nhân sự", icon: Users, perm: "staff" },
            { href: "/admin/documents", label: "Hợp đồng", icon: FileSignature, perm: "documents" },
          ]
            .filter((tab) => tab.perm === "all" || isSuperAdmin || userPerms.includes("all") || userPerms.includes(tab.perm))
            .map((tab) => {
              const TabIcon = tab.icon;
              const active = tab.exact
                ? pathname === tab.href
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold transition-colors ${
                    active ? "text-[#C8102E]" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <TabIcon size={18} className={active ? "text-[#C8102E]" : "text-slate-500"} />
                  <span className="truncate">{tab.label}</span>
                </Link>
              );
            })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold text-slate-500 hover:text-slate-800"
          >
            <Menu size={18} />
            <span>Menu</span>
          </button>
        </nav>
      </div>

      {/* Install / Download App Modal */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-[#0B1221] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1">
                  <img src="/images/site-logo-maintech.png" alt="Maintech ERP" className="h-full w-full object-contain" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Tải / Cài App Maintech ERP</h3>
                  <p className="text-[11px] text-slate-300">Mở toàn màn hình như ứng dụng trên điện thoại &amp; PC</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Smartphone size={15} className="text-[#C8102E]" />
                  Trên iPhone / iPad (Safari)
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-slate-600">
                  <li>Mở link Admin này bằng trình duyệt <strong>Safari</strong>.</li>
                  <li>Bấm nút <strong>Chia sẻ (Share ↑)</strong> ở thanh dưới cùng.</li>
                  <li>Chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong> → bấm <strong>Thêm</strong>.</li>
                </ol>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Smartphone size={15} className="text-emerald-600" />
                  Trên Android (Chrome — Thêm tức thì 1 giây)
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-slate-600">
                  <li>Bấm dấu <strong>3 chấm (⋮)</strong> góc phải trên của Chrome.</li>
                  <li>Chọn <strong>Thêm vào màn hình chính</strong> → bấm <strong>Tạo lối tắt (Create shortcut)</strong>.</li>
                  <li>Icon <strong>Maintech ERP</strong> sẽ hiện ngay lập tức trên màn hình chính mà không cần chờ tải.</li>
                </ol>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Monitor size={15} className="text-blue-600" />
                    Máy tính (Windows / Mac)
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">Tải nhanh biểu tượng mở thẳng Admin ERP ra Desktop</p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadDesktopShortcut}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors"
                >
                  <Download size={14} />
                  Tải Shortcut
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Executive Persistent Reminder Popup on Entry (Reappears every visit until all pending items are reviewed/approved) */}
      {showExecPopup && execPending.totalCount > 0 && pathname !== "/admin/approvals" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-amber-200">
            <div className="flex items-center justify-between border-b bg-slate-900 px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                  <PenTool size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    Nhắc việc Ban Giám đốc ({execPending.totalCount} mục chờ duyệt / ký)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Hệ thống sẽ tiếp tục nhắc mỗi lần vào cho đến khi các mục này được xử lý.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem("maintech_exec_reminder_dismissed", "1");
                  } catch {}
                  setShowExecPopup(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
                  <div className="text-[11px] font-semibold text-amber-800">HĐ / Giấy tờ chờ đọc &amp; ký</div>
                  <div className="text-lg font-extrabold text-slate-900">{execPending.docsCount}</div>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5">
                  <div className="text-[11px] font-semibold text-rose-800">Phiếu Tài chính chờ duyệt</div>
                  <div className="text-lg font-extrabold text-slate-900">{execPending.financeCount}</div>
                </div>
              </div>

              {execPending.items.length > 0 && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden">
                  {execPending.items.map((it) => (
                    <div key={it.id} className="px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          {it.kind}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate">{it.title}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 truncate">{it.meta}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem("maintech_exec_reminder_dismissed", "1");
                  } catch {}
                  setShowExecPopup(false);
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Nhắc lại lần sau
              </button>
              <Link
                href="/admin/approvals"
                onClick={() => {
                  try {
                    sessionStorage.setItem("maintech_exec_reminder_dismissed", "1");
                  } catch {}
                  setShowExecPopup(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-bold text-white hover:bg-[#a60d26]"
              >
                <PenTool size={13} /> Mở Trình ký &amp; Duyệt ngay
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
