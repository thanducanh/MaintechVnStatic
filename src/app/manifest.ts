// 📍 File: src/app/manifest.ts
// Dynamic PWA Manifest: Tự động cấp cấu hình App di động chuẩn cho cả Public Web lẫn Admin ERP
import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function manifest(): MetadataRoute.Manifest {
  const appMode = (process.env.APP_MODE || "public").toLowerCase();
  const isAdmin = appMode === "admin";

  if (isAdmin) {
    return {
      id: "/admin",
      name: "Maintech ERP",
      short_name: "Maintech ERP",
      description: "Hệ thống quản trị nội bộ Maintech Vietnam",
      start_url: "/admin/login",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      background_color: "#0B1221",
      theme_color: "#0B1221",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    };
  }

  return {
    id: "/",
    name: "Maintech Vietnam",
    short_name: "Maintech VN",
    description: "Giải pháp Kỹ thuật Thiết bị Cảng biển, Nâng hạ & Nhà máy Công nghiệp",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B0F19",
    theme_color: "#C8102E",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
