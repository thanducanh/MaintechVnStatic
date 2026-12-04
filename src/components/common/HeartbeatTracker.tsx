"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function HeartbeatTracker({ type }: { type: "PUBLIC_WEB" | "ADMIN_PANEL" }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (type !== "PUBLIC_WEB") return;
    if (pathname?.startsWith("/admin")) return;

    let sessionId = sessionStorage.getItem("visitor_session_id");
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem("visitor_session_id", sessionId);
    }

    if (sessionStorage.getItem("maintech_visit_logged") === "1") return;
    sessionStorage.setItem("maintech_visit_logged", "1");

    fetch("/api/track-visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, sessionId }),
    }).catch(() => {
      sessionStorage.removeItem("maintech_visit_logged");
    });
  }, [pathname, type]);

  return null;
}
