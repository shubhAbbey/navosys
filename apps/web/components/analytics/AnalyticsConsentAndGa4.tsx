"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import {
  flushAttributionOnConsentGrant,
  recordAttributionVisit,
} from "@/lib/analytics/attribution";
import {
  type AnalyticsConsentChoice,
  CONSENT_EVENT_NAME,
  CONSENT_OPEN_BANNER_EVENT,
  getConsentChoice,
  saveConsentChoice,
} from "@/lib/analytics/consent";
import {
  configureGa4,
  getGaMeasurementId,
  initGoogleConsentDefault,
  trackGaEvent,
  trackGaPageView,
  updateGoogleConsent,
} from "@/lib/analytics/ga4";
import { isPrivacyOptOutEnabled } from "@/lib/telemetry/privacy-analytics";

export interface AnalyticsConsentAndGa4Props {
  measurementIdOverride?: string | null;
}

function classifyPageType(pathname: string): string {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/services")) return "services";
  if (pathname.startsWith("/industries")) return "industries";
  if (pathname.startsWith("/case-studies")) return "case_studies";
  if (pathname.startsWith("/insights")) return "insights";
  if (pathname.startsWith("/contact")) return "contact";
  if (pathname.startsWith("/admin")) return "admin";
  return "standard";
}

/**
 * Manages Mist Blue cookie consent, Consent Mode v2 state, gated GA4 loading,
 * deduplicated App Router page views, and contact-link interaction tracking.
 */
export function AnalyticsConsentAndGa4({
  measurementIdOverride,
}: AnalyticsConsentAndGa4Props) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const measurementId = getGaMeasurementId(measurementIdOverride);

  const [consent, setConsent] = useState<AnalyticsConsentChoice | null>(null);
  const [bannerOpen, setBannerOpen] = useState(false);
  const [gaReady, setGaReady] = useState(false);

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    const initial = getConsentChoice();
    setConsent(initial);

    if (measurementId) {
      initGoogleConsentDefault();
    }

    if (initial === null && !isAdminRoute && !isPrivacyOptOutEnabled()) {
      setBannerOpen(true);
    }

    const onOpenBanner = () => {
      if (!isPrivacyOptOutEnabled()) {
        setBannerOpen(true);
      }
    };
    const onConsentChange = (event: Event) => {
      const next = (event as CustomEvent<AnalyticsConsentChoice>).detail;
      setConsent(next);
      if (measurementId) {
        updateGoogleConsent(next === "granted");
      }
    };

    window.addEventListener(CONSENT_OPEN_BANNER_EVENT, onOpenBanner);
    window.addEventListener(CONSENT_EVENT_NAME, onConsentChange);
    return () => {
      window.removeEventListener(CONSENT_OPEN_BANNER_EVENT, onOpenBanner);
      window.removeEventListener(CONSENT_EVENT_NAME, onConsentChange);
    };
  }, [isAdminRoute, measurementId]);

  useEffect(() => {
    if (!measurementId || consent !== "granted") {
      setGaReady(false);
      return;
    }

    configureGa4(measurementId);
  }, [consent, measurementId]);

  useEffect(() => {
    if (isAdminRoute) {
      return;
    }

    const searchStr = searchParams?.toString() || "";
    const pagePath = searchStr ? `${pathname}?${searchStr}` : pathname;
    const pageLocation =
      typeof window !== "undefined" ? window.location.href : pagePath;

    const attributionOutcome = recordAttributionVisit({
      pagePath: pathname,
      fullUrl: pageLocation,
      searchParams: new URLSearchParams(searchStr),
      rawReferrer: typeof document !== "undefined" ? document.referrer : null,
      currentHost:
        typeof window !== "undefined" ? window.location.hostname : null,
    });

    if (!measurementId || consent !== "granted" || !gaReady) {
      return;
    }

    const pageTitle =
      typeof document !== "undefined" ? document.title : undefined;
    const activeTouch =
      attributionOutcome.state.latest_touch ??
      attributionOutcome.state.first_touch;

    if (attributionOutcome.isNewUtmLanding && activeTouch) {
      trackGaEvent(
        "utm_landing",
        {
          page_path: pathname,
          page_location: pageLocation,
          page_type: classifyPageType(pathname),
          source: activeTouch.utm_source,
          medium: activeTouch.utm_medium,
          campaign: activeTouch.utm_campaign,
          content: activeTouch.utm_content,
          term: activeTouch.utm_term,
        },
        { measurementId }
      );
    }

    trackGaPageView(
      {
        pagePath,
        pageLocation,
        pageTitle,
        pageType: classifyPageType(pathname),
        source: searchParams?.get("utm_source") ?? activeTouch?.utm_source,
        medium: searchParams?.get("utm_medium") ?? activeTouch?.utm_medium,
        campaign: searchParams?.get("utm_campaign") ?? activeTouch?.utm_campaign,
        content: searchParams?.get("utm_content") ?? activeTouch?.utm_content,
        term: searchParams?.get("utm_term") ?? activeTouch?.utm_term,
      },
      { measurementId }
    );
  }, [consent, gaReady, isAdminRoute, measurementId, pathname, searchParams]);

  useEffect(() => {
    if (isAdminRoute || !measurementId || consent !== "granted") {
      return;
    }

    function handleLinkClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) {
        return;
      }

      const rawHref = anchor.getAttribute("href")?.trim() || "";
      const lowerHref = rawHref.toLowerCase();

      if (lowerHref.startsWith("mailto:")) {
        trackGaEvent(
          "email_click",
          {
            page_path: pathname,
            page_type: classifyPageType(pathname),
          },
          { measurementId }
        );
      } else if (lowerHref.startsWith("tel:")) {
        trackGaEvent(
          "phone_click",
          {
            page_path: pathname,
            page_type: classifyPageType(pathname),
          },
          { measurementId }
        );
      } else if (
        lowerHref.includes("wa.me/") ||
        lowerHref.includes("api.whatsapp.com/")
      ) {
        trackGaEvent(
          "whatsapp_click",
          {
            page_path: pathname,
            page_type: classifyPageType(pathname),
          },
          { measurementId }
        );
      }
    }

    document.addEventListener("click", handleLinkClick, { passive: true });
    return () => {
      document.removeEventListener("click", handleLinkClick);
    };
  }, [consent, isAdminRoute, measurementId, pathname]);

  const handleConsentDecision = (choice: AnalyticsConsentChoice) => {
    saveConsentChoice(choice);
    setConsent(choice);
    setBannerOpen(false);
    if (choice === "granted") {
      flushAttributionOnConsentGrant();
    }
    if (measurementId) {
      updateGoogleConsent(choice === "granted");
    }
  };

  return (
    <>
      {measurementId && consent === "granted" && !isAdminRoute ? (
        <Script
          id="navosys-ga4-gtag"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
            measurementId
          )}`}
          strategy="afterInteractive"
          onLoad={() => {
            configureGa4(measurementId);
            setGaReady(true);
          }}
        />
      ) : null}

      {bannerOpen && !isAdminRoute ? (
        <aside
          role="dialog"
          aria-label="Analytics privacy preferences"
          className="fixed bottom-4 left-4 z-50 w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-surface/95 p-4 shadow-[0_18px_42px_-16px_rgba(37,59,83,0.22)] backdrop-blur-md"
        >
          <p className="text-xs font-semibold tracking-[0.08em] text-navy uppercase">
            Analytics &amp; Privacy
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-navy-muted">
            NAVOSYS uses essential storage for forms and optional privacy-safe
            analytics to understand campaign performance—never sending personal
            contact details to third parties.{" "}
            <Link
              href="/cookie-policy"
              className="font-medium text-navy underline underline-offset-4 hover:text-hover-accent"
            >
              Cookie Policy
            </Link>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => handleConsentDecision("granted")}
            >
              Accept Analytics
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleConsentDecision("denied")}
            >
              Essential Only
            </Button>
          </div>
        </aside>
      ) : null}
    </>
  );
}
