import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { NextRequest } from "next/server";
import { AnalyticsConsentAndGa4 } from "@/components/analytics/AnalyticsConsentAndGa4";
import { middleware } from "@/middleware";
import {
  CONSENT_COOKIE_NAME,
  CONSENT_REGION_COOKIE_NAME,
  getConsentChoice,
  hasAnalyticsConsent,
  requiresExplicitConsentForCountry,
  resolveConsentRegionMode,
  saveConsentChoice,
  shouldShowConsentBanner,
} from "@/lib/analytics/consent";
import {
  getGaMeasurementId,
  resetGaTrackingStateForTests,
  sanitizeGaEventParams,
  trackGaEvent,
  trackGaPageView,
} from "@/lib/analytics/ga4";
import { buildSecurityHeaders } from "@/lib/security/headers";

let mockPathname = "/services/ai-integration";
let mockSearchParams = new URLSearchParams(
  "utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_launch"
);

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

vi.mock("next/script", () => ({
  default: function MockNextScript({
    id,
    src,
    onLoad,
  }: {
    id?: string;
    src?: string;
    onLoad?: () => void;
  }) {
    useEffect(() => {
      onLoad?.();
    }, [onLoad]);
    return <span data-testid={id} data-src={src} />;
  },
}));

function clearCookies() {
  document.cookie = `${CONSENT_COOKIE_NAME}=; Path=/; Max-Age=0`;
  document.cookie = `${CONSENT_REGION_COOKIE_NAME}=; Path=/; Max-Age=0`;
}

describe("Phase 1 — GA4 Foundation, Consent Mode & PII Protection", () => {
  afterEach(() => {
    clearCookies();
    resetGaTrackingStateForTests();
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    delete window.gtag;
    delete window.dataLayer;
    Object.defineProperty(navigator, "doNotTrack", {
      value: null,
      configurable: true,
    });
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: undefined,
      configurable: true,
    });
    mockPathname = "/services/ai-integration";
    mockSearchParams = new URLSearchParams(
      "utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_launch"
    );
  });

  it("validates GA4 measurement ID format cleanly", () => {
    expect(getGaMeasurementId("G-ABC123456")).toBe("G-ABC123456");
    expect(getGaMeasurementId("g-test999")).toBe("G-TEST999");
    expect(getGaMeasurementId("UA-12345-1")).toBeNull();
    expect(getGaMeasurementId("")).toBeNull();
  });

  it("strips PII keys and email/phone values from GA4 event parameters", () => {
    const clean = sanitizeGaEventParams({
      service_name: "ai-integration",
      form_type: "quote",
      email: "user@example.com",
      workEmail: "founder@acme.io",
      phone: "+919876543210",
      fullName: "Alice",
      message: "Confidential inquiry body",
      campaign: "ai_launch",
      source: "user@spoofed-email.com",
    });

    expect(clean).toEqual({
      service_name: "ai-integration",
      form_type: "quote",
      campaign: "ai_launch",
    });
  });

  it("does not load GA4 script before explicit consent in UK/EU strict mode and fires deduplicated page_view + service_page_view once granted", () => {
    document.cookie = `${CONSENT_REGION_COOKIE_NAME}=strict; Path=/`;
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-NAVOSYS01";
    const { container } = render(<AnalyticsConsentAndGa4 />);

    expect(
      screen.getByRole("dialog", { name: /Analytics privacy preferences/i })
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-testid="navosys-ga4-gtag"]')
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Accept Analytics" }));

    expect(getConsentChoice()).toBe("granted");
    const scriptEl = container.querySelector('[data-testid="navosys-ga4-gtag"]');
    expect(scriptEl).not.toBeNull();
    expect(scriptEl).toHaveAttribute(
      "data-src",
      "https://www.googletagmanager.com/gtag/js?id=G-NAVOSYS01"
    );

    const calls = (window.dataLayer || []) as unknown[][];
    const pageViews = calls.filter(
      (entry) => entry[0] === "event" && entry[1] === "page_view"
    );
    const serviceViews = calls.filter(
      (entry) => entry[0] === "event" && entry[1] === "service_page_view"
    );

    expect(pageViews).toHaveLength(1);
    expect(serviceViews).toHaveLength(1);
    expect(serviceViews[0][2]).toMatchObject({
      service_name: "ai-integration",
      source: "linkedin",
    });

    // Duplicate call for exact same URL must not fire another page_view
    const secondTry = trackGaPageView({
      pagePath: "/services/ai-integration",
      pageLocation: window.location.href,
    });
    expect(secondTry).toBe(false);
  });

  it("blocks analytics when DNT or denied consent is active and allows gtag in CSP headers", () => {
    saveConsentChoice("granted");
    Object.defineProperty(navigator, "doNotTrack", {
      value: "1",
      configurable: true,
    });

    expect(getConsentChoice()).toBe("denied");
    expect(
      trackGaEvent(
        "quotation_request",
        { form_type: "quote" },
        { measurementId: "G-NAVOSYS01" }
      )
    ).toBe(false);

    const headers = buildSecurityHeaders({ isProduction: true });
    const csp =
      headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
    expect(csp).toContain("https://www.googletagmanager.com");
  });

  it("hides banner and tracks by default (including localhost/IN/US), showing opt-in banner only for UK/EU unless DNT/GPC or opted out", () => {
    expect(requiresExplicitConsentForCountry("GB")).toBe(true);
    expect(requiresExplicitConsentForCountry("DE")).toBe(true);
    expect(requiresExplicitConsentForCountry("FR")).toBe(true);
    expect(requiresExplicitConsentForCountry("CH")).toBe(true);
    expect(requiresExplicitConsentForCountry(null)).toBe(false);
    expect(requiresExplicitConsentForCountry("IN")).toBe(false);
    expect(requiresExplicitConsentForCountry("US")).toBe(false);
    expect(requiresExplicitConsentForCountry("SG")).toBe(false);
    expect(requiresExplicitConsentForCountry("AE")).toBe(false);

    expect(resolveConsentRegionMode("GB")).toBe("strict");
    expect(resolveConsentRegionMode("IN")).toBe("standard");
    expect(resolveConsentRegionMode(null)).toBe("standard");

    const gbReq = new NextRequest("https://navosys.in/services", {
      headers: { "x-vercel-ip-country": "GB" },
    });
    const gbRes = middleware(gbReq);
    expect(gbRes.cookies.get(CONSENT_REGION_COOKIE_NAME)?.value).toBe("strict");

    const localReq = new NextRequest("http://localhost:3000/services");
    const localRes = middleware(localReq);
    expect(localRes.cookies.get(CONSENT_REGION_COOKIE_NAME)?.value).toBe(
      "standard"
    );

    const inReq = new NextRequest("https://navosys.in/services", {
      headers: { "x-vercel-ip-country": "IN" },
    });
    const inRes = middleware(inReq);
    expect(inRes.cookies.get(CONSENT_REGION_COOKIE_NAME)?.value).toBe(
      "standard"
    );

    // Default (no region cookie / localhost / India / US) with DNT/GPC off -> hidden banner + auto-granted
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-NAVOSYS01";

    expect(shouldShowConsentBanner()).toBe(false);
    expect(hasAnalyticsConsent()).toBe(true);

    const { container, unmount } = render(<AnalyticsConsentAndGa4 />);
    expect(
      screen.queryByRole("dialog", { name: /Analytics privacy preferences/i })
    ).toBeNull();
    expect(
      container.querySelector('[data-testid="navosys-ga4-gtag"]')
    ).not.toBeNull();
    unmount();

    // Explicit opt-out or GPC still blocks analytics even when banner is hidden by default
    saveConsentChoice("denied");
    expect(hasAnalyticsConsent()).toBe(false);

    clearCookies();
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: true,
      configurable: true,
    });
    expect(hasAnalyticsConsent()).toBe(false);
  });
});
