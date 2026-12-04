"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FloatingContactBar from "@/components/FloatingContactBar";

export default function PublicShell({ children, siteLogo, homepageConfig, contactData }: { children: React.ReactNode, siteLogo?: string | null, homepageConfig?: any, contactData?: any }) {
    const pathname = usePathname();
    const isPrivate = pathname?.startsWith("/admin") || pathname?.startsWith("/login") || pathname?.startsWith("/profile");

    useEffect(() => {
        if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
        const isQuickTunnel = window.location.hostname.endsWith(".trycloudflare.com");
        if (!isQuickTunnel) {
            navigator.serviceWorker.register("/sw.js").catch(() => {});
        }
    }, []);

    if (isPrivate) return <>{children}</>;

    return (
        <>
            <Navbar initialSiteLogo={siteLogo} initialHomepageConfig={homepageConfig} />
            {children}
            <Footer contactData={contactData} />
            <FloatingContactBar />
        </>
    );
}
