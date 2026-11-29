import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderNav, StickyConversionBar } from "@/components/layout";
import { CtaBannerSection } from "@/components/sections";
import { ServiceDetailView } from "@/components/services";
import {
  buildCtaTrackingProps,
  hasExplicitConversionSection,
  normalizeAuditPath,
  shouldSuppressConversionUi,
} from "@/lib/conversion/cta-audit";
import {
  DEFAULT_CONVERSION_CONFIG,
  normalizeGlobalSettings,
} from "@/lib/strapi/global";
import type { CmsService } from "@/types/cms";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

const MOCK_SERVICE: CmsService = {
  slug: "cloud-infrastructure",
  title: "Cloud Infrastructure",
  fullPath: "/services/cloud-infrastructure",
  pillar: "cloud-and-it",
  summary: "Resilient multi-region cloud platforms with automated governance.",
  featuredImage: null,
  order: 1,
  isFeatured: false,
  description: "Architect and operate compliant cloud environments.",
  capabilities: [],
  benefits: [],
  deliverables: [],
  technologies: [],
  useCases: [],
  processSteps: [],
  faqs: [],
  sections: [],
  relatedServices: [],
  isIndexable: true,
  primaryCta: {
    label: "Get a Quote",
    url: "/contact/get-quote?service=cloud-infrastructure",
    variant: "primary",
    isVisible: true,
    trackingId: "svc-cloud-quote",
  },
  secondaryCta: {
    label: "Book a Consultation",
    url: "/contact/book-consultation?service=cloud-infrastructure",
    variant: "outline",
    isVisible: true,
    trackingId: "svc-cloud-consult",
  },
  seo: null,
};

describe("P18 Conversion Optimization & Pervasive CTA Audit", () => {
  beforeEach(() => {
    mockPathname = "/services";
    window.sessionStorage.clear();
    Object.defineProperty(window, "scrollY", {
      value: 0,
      writable: true,
      configurable: true,
    });
  });

  it("normalizes paths and enforces suppression on careers, legal, and contact routes", () => {
    expect(normalizeAuditPath("/privacy/")).toBe("/privacy");
    expect(normalizeAuditPath("/contact/get-quote?service=ai")).toBe(
      "/contact/get-quote"
    );

    expect(shouldSuppressConversionUi({ pathname: "/privacy" })).toBe(true);
    expect(shouldSuppressConversionUi({ pathname: "/terms" })).toBe(true);
    expect(shouldSuppressConversionUi({ pathname: "/cookie-policy" })).toBe(
      true
    );
    expect(shouldSuppressConversionUi({ pathname: "/careers" })).toBe(true);
    expect(shouldSuppressConversionUi({ pathname: "/careers/backend" })).toBe(
      true
    );
    expect(
      shouldSuppressConversionUi({ pathname: "/contact/get-quote" })
    ).toBe(true);
    expect(
      shouldSuppressConversionUi({
        pathname: "/custom-compliance-notice",
        pageType: "legal",
      })
    ).toBe(true);
    expect(
      shouldSuppressConversionUi({
        pathname: "/join-us",
        pageType: "careers",
      })
    ).toBe(true);

    expect(shouldSuppressConversionUi({ pathname: "/" })).toBe(false);
    expect(shouldSuppressConversionUi({ pathname: "/services" })).toBe(false);
    expect(
      shouldSuppressConversionUi({ pathname: "/services/cloud-infrastructure" })
    ).toBe(false);
    expect(
      shouldSuppressConversionUi({ pathname: "/industries/healthcare" })
    ).toBe(false);
    expect(
      shouldSuppressConversionUi({ pathname: "/case-studies/core-platform" })
    ).toBe(false);
    expect(
      shouldSuppressConversionUi({ pathname: "/insights/cloud-checklist" })
    ).toBe(false);
  });

  it("generates deterministic CTA tracking attributes and detects explicit CTA sections", () => {
    expect(
      buildCtaTrackingProps(
        { label: "Get a Quote", trackingId: "hero-quote" },
        "hero",
        "home"
      )
    ).toEqual({
      "data-cta-id": "hero-quote",
      "data-cta-placement": "hero",
      "data-cta-context": "home",
    });

    expect(
      buildCtaTrackingProps({ label: "Book Consultation" }, "section-cta")
    ).toEqual({
      "data-cta-id": "section-cta-book-consultation",
      "data-cta-placement": "section-cta",
    });

    expect(
      hasExplicitConversionSection([
        {
          __component: "sections.cta-banner",
          heading: "Talk to Engineering",
          isVisible: true,
        },
      ])
    ).toBe(true);

    expect(
      hasExplicitConversionSection([
        {
          __component: "sections.cta-banner",
          heading: "Hidden CTA",
          isVisible: false,
        },
        {
          __component: "sections.rich-text",
          heading: "Details",
          content: "Plain text",
        },
      ])
    ).toBe(false);
  });

  it("normalizes CMS conversionConfig with Mist Blue defaults and overrides", () => {
    const withDefaults = normalizeGlobalSettings({
      siteName: "NAVOSYS",
    });
    expect(withDefaults.conversionConfig).toEqual(DEFAULT_CONVERSION_CONFIG);

    const withOverride = normalizeGlobalSettings({
      siteName: "NAVOSYS",
      conversionConfig: {
        ...DEFAULT_CONVERSION_CONFIG,
        scrollThresholdPx: 480,
        stickyEnabled: false,
        excludedPaths: ["/privacy", "/terms"],
      },
    });
    expect(withOverride.conversionConfig?.scrollThresholdPx).toBe(480);
    expect(withOverride.conversionConfig?.stickyEnabled).toBe(false);
    expect(withOverride.conversionConfig?.excludedPaths).toEqual([
      "/privacy",
      "/terms",
    ]);
  });

  it("attaches tracking attributes across header, section banner, and contextual service hero CTAs", () => {
    const { container } = render(
      <>
        <HeaderNav
          items={[]}
          primaryCta={{
            label: "Get a Quote",
            url: "/contact/get-quote",
            variant: "primary",
            isVisible: true,
            trackingId: "header-get-quote",
          }}
          secondaryCta={{
            label: "Book a Consultation",
            url: "/contact/book-consultation",
            variant: "outline",
            isVisible: true,
            trackingId: "header-book-consultation",
          }}
        />
        <CtaBannerSection
          section={{
            __component: "sections.cta-banner",
            heading: "Ready to Scale?",
            variant: "footer_cta",
            primaryCta: {
              label: "Start Scope",
              url: "/contact/get-quote",
              variant: "primary",
              isVisible: true,
              trackingId: "footer-start-scope",
            },
            surface: "navy",
          }}
        />
        <ServiceDetailView service={MOCK_SERVICE} />
      </>
    );

    expect(
      container.querySelector(
        '[data-cta-id="header-get-quote"][data-cta-placement="header-desktop"]'
      )
    ).toBeInTheDocument();
    expect(
      container.querySelector(
        '[data-cta-id="footer-start-scope"][data-cta-placement="end-of-page-cta"]'
      )
    ).toBeInTheDocument();
    expect(
      container.querySelector(
        '[data-cta-id="svc-cloud-quote"][data-cta-placement="service-hero"][data-cta-context="cloud-infrastructure"]'
      )
    ).toBeInTheDocument();
  });

  it("shows sticky desktop and mobile CTAs after scroll threshold, supports dismissal, and suppresses on excluded routes", () => {
    mockPathname = "/services/cloud-infrastructure";

    const { rerender } = render(
      <StickyConversionBar config={DEFAULT_CONVERSION_CONFIG} />
    );

    expect(
      screen.queryByRole("region", { name: "Quick project consultation" })
    ).not.toBeInTheDocument();

    act(() => {
      Object.defineProperty(window, "scrollY", {
        value: 400,
        writable: true,
        configurable: true,
      });
      window.dispatchEvent(new Event("scroll"));
    });

    const desktopRegion = screen.getByRole("region", {
      name: "Quick project consultation",
    });
    const mobileRegion = screen.getByRole("region", {
      name: "Mobile quick actions",
    });

    expect(desktopRegion).toBeInTheDocument();
    expect(mobileRegion).toBeInTheDocument();
    expect(
      desktopRegion.querySelector(
        '[data-cta-id="sticky-get-quote"][data-cta-placement="sticky-desktop"]'
      )
    ).toBeInTheDocument();
    expect(
      mobileRegion.querySelector(
        '[data-cta-id="sticky-get-quote"][data-cta-placement="sticky-mobile"]'
      )
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss quick consultation prompt" })
    );
    expect(
      screen.queryByRole("region", { name: "Quick project consultation" })
    ).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem("navosys:sticky-cta:dismissed")).toBe(
      "1"
    );

    // Verify clean suppression on legal, careers, and contact routes even when forceVisible is set
    window.sessionStorage.clear();
    for (const suppressedPath of [
      "/privacy",
      "/terms",
      "/cookie-policy",
      "/careers",
      "/contact/get-quote",
    ]) {
      mockPathname = suppressedPath;
      rerender(
        <StickyConversionBar
          config={DEFAULT_CONVERSION_CONFIG}
          forceVisible
        />
      );
      expect(
        screen.queryByRole("region", { name: "Quick project consultation" })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Mobile quick actions" })
      ).not.toBeInTheDocument();
    }
  });
});
