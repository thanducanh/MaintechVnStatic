"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_ID || "zo8cm6vg5q";

export default function ClarityTracker() {
  const pathname = usePathname();

  // Never track or record private Admin ERP / Login screens
  if (!CLARITY_PROJECT_ID || pathname?.startsWith("/admin") || pathname?.startsWith("/login")) {
    return null;
  }

  return (
    <Script
      id="microsoft-clarity"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");`,
      }}
    />
  );
}
