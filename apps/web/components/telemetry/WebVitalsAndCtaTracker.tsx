"use client";

import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { useEffect } from "react";
import { sendPrivacyAnalyticsEvent } from "@/lib/telemetry/privacy-analytics";

/**
 * Lightweight cookieless Core Web Vitals & CTA attribution observer.
 * Emits events strictly when NEXT_PUBLIC_ANALYTICS_ENDPOINT is configured and DNT/GPC is disabled.
 */
export function WebVitalsAndCtaTracker() {
  const pathname = usePathname() || "/";

  useReportWebVitals((metric) => {
    sendPrivacyAnalyticsEvent({
      type: "web_vital",
      name: metric.name,
      value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
      rating: metric.rating,
      path: pathname,
    });
  });

  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const ctaEl = target?.closest<HTMLElement>("[data-cta-id]");
      if (!ctaEl) {
        return;
      }

      const ctaId = ctaEl.dataset.ctaId;
      if (!ctaId) {
        return;
      }

      sendPrivacyAnalyticsEvent({
        type: "cta_click",
        name: "cta_click",
        ctaId,
        placement: ctaEl.dataset.ctaPlacement || "unknown",
        ...(ctaEl.dataset.ctaContext
          ? { context: ctaEl.dataset.ctaContext }
          : {}),
        path: pathname,
      });
    }

    document.addEventListener("click", handleDocumentClick, { passive: true });
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [pathname]);

  return null;
}
