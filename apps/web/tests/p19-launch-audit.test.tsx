import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as healthGet } from "@/app/api/health/route";
import NotFound from "@/app/not-found";
import robots from "@/app/robots";
import { WebVitalsAndCtaTracker } from "@/components/telemetry/WebVitalsAndCtaTracker";
import {
  buildApiCacheHeaders,
  buildSecurityHeaders,
} from "@/lib/security/headers";
import {
  isPrivacyOptOutEnabled,
  sendPrivacyAnalyticsEvent,
} from "@/lib/telemetry/privacy-analytics";

vi.mock("next/navigation", () => ({
  usePathname: () => "/services/cloud-infrastructure",
}));

vi.mock("next/web-vitals", () => ({
  useReportWebVitals: vi.fn(),
}));

describe("P19 SEO, Security, Telemetry, Health & Launch Readiness Audit", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT;
    Object.defineProperty(navigator, "doNotTrack", {
      value: null,
      configurable: true,
    });
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: undefined,
      configurable: true,
    });
  });

  it("generates OWASP security headers for production without unsafe-eval and enables HSTS", () => {
    const prodHeaders = buildSecurityHeaders({
      isProduction: true,
      strapiUrl: "https://cms.navosys.in",
    });

    const headerMap = new Map(prodHeaders.map((h) => [h.key, h.value]));
    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(headerMap.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(headerMap.get("Strict-Transport-Security")).toContain(
      "max-age=31536000"
    );

    const csp = headerMap.get("Content-Security-Policy") || "";
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("https://cms.navosys.in");
    expect(csp).not.toContain("'unsafe-eval'");

    const devHeaders = buildSecurityHeaders({ isProduction: false });
    const devMap = new Map(devHeaders.map((h) => [h.key, h.value]));
    expect(devMap.has("Strict-Transport-Security")).toBe(false);
    expect(devMap.get("Content-Security-Policy")).toContain("'unsafe-eval'");

    const apiHeaders = buildApiCacheHeaders();
    expect(apiHeaders).toEqual([
      { key: "Cache-Control", value: "no-store, max-age=0" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ]);
  });

  it("reports operational readiness on /api/health including strict CMS dependency mode", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 204 }))
    );

    const okRes = await healthGet(new Request("http://localhost:3000/api/health"));
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Cache-Control")).toBe("no-store, max-age=0");
    const okJson = (await okRes.json()) as {
      ok: boolean;
      status: string;
      cmsReachable: boolean;
    };
    expect(okJson).toMatchObject({
      ok: true,
      status: "ok",
      cmsReachable: true,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("Connection refused");
      })
    );

    const degradedRes = await healthGet(
      new Request("http://localhost:3000/api/health")
    );
    expect(degradedRes.status).toBe(200);
    const degradedJson = (await degradedRes.json()) as {
      ok: boolean;
      status: string;
      cmsReachable: boolean;
    };
    expect(degradedJson).toMatchObject({
      ok: true,
      status: "degraded",
      cmsReachable: false,
    });

    const strictFailRes = await healthGet(
      new Request("http://localhost:3000/api/health?strict=true")
    );
    expect(strictFailRes.status).toBe(503);
    const strictJson = (await strictFailRes.json()) as {
      ok: boolean;
      cmsReachable: boolean;
    };
    expect(strictJson).toMatchObject({
      ok: false,
      cmsReachable: false,
    });
  });

  it("respects Do Not Track & Global Privacy Control and dispatches cookieless CTA beacons when opted in", () => {
    process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT = "/api/telemetry";
    const sendBeaconMock = vi.fn<
      (url: string | URL, data?: BodyInit | null) => boolean
    >(() => true);
    Object.defineProperty(navigator, "sendBeacon", {
      value: sendBeaconMock,
      configurable: true,
    });

    Object.defineProperty(navigator, "doNotTrack", {
      value: "1",
      configurable: true,
    });
    expect(isPrivacyOptOutEnabled()).toBe(true);
    expect(
      sendPrivacyAnalyticsEvent({
        type: "cta_click",
        name: "cta_click",
        ctaId: "header-get-quote",
        path: "/",
      })
    ).toBe(false);
    expect(sendBeaconMock).not.toHaveBeenCalled();

    Object.defineProperty(navigator, "doNotTrack", {
      value: "0",
      configurable: true,
    });
    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: true,
      configurable: true,
    });
    expect(isPrivacyOptOutEnabled()).toBe(true);

    Object.defineProperty(navigator, "globalPrivacyControl", {
      value: false,
      configurable: true,
    });
    expect(isPrivacyOptOutEnabled()).toBe(false);

    render(
      <>
        <WebVitalsAndCtaTracker />
        <a
          href="/contact/get-quote"
          data-cta-id="svc-cloud-quote"
          data-cta-placement="service-hero"
          data-cta-context="cloud-infrastructure"
        >
          Get a Quote
        </a>
      </>
    );

    fireEvent.click(screen.getByRole("link", { name: "Get a Quote" }));
    expect(sendBeaconMock).toHaveBeenCalledTimes(1);
    expect(sendBeaconMock.mock.calls[0]?.[0]).toBe("/api/telemetry");
  });

  it("configures crawler directives cleanly in robots() and accessible fallback navigation in NotFound", () => {
    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);
    const rules = Array.isArray(robotsConfig.rules)
      ? robotsConfig.rules[0]
      : robotsConfig.rules;
    expect(rules?.disallow).toEqual([
      "/api/",
      "/admin/",
      "/p05-test",
      "/p06-section-builder-test",
    ]);

    render(<NotFound />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Return home" })
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "Explore services" })
    ).toHaveAttribute("href", "/services");
  });
});
