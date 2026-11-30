import { existsSync, readFileSync } from "fs";
import path from "path";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import NotFound from "@/app/not-found";
import { Footer, Header, StickyConversionBar } from "@/components/layout";
import {
  DEFAULT_BRAND_MARK_DARK,
  DEFAULT_BRAND_MARK_LIGHT,
  DEFAULT_CONVERSION_CONFIG,
  DEFAULT_FAVICON_SVG,
  normalizeGlobalSettings,
} from "@/lib/strapi/global";
import type { SiteLayoutData } from "@/types/cms";

const MOCK_LAYOUT: SiteLayoutData = {
  source: "fallback",
  global: {
    siteName: "NAVOSYS",
    tagline: "Building What's Next.",
    siteUrl: "https://navosys.in",
    logoLight: {
      url: "/brand/navosys-master-logo.svg",
      alternativeText: "NAVOSYS logo",
      width: 2009,
      height: 344,
    },
    logoDark: {
      url: "/brand/navosys-master-logo-dark.svg",
      alternativeText: "NAVOSYS logo",
      width: 2009,
      height: 344,
    },
    brandMark: DEFAULT_BRAND_MARK_LIGHT,
    brandMarkDark: DEFAULT_BRAND_MARK_DARK,
    favicon: DEFAULT_FAVICON_SVG,
    announcement: null,
    primaryCta: {
      label: "Get a Quote",
      url: "/contact/get-quote",
      variant: "primary",
      isVisible: true,
    },
    secondaryCta: {
      label: "Book a Consultation",
      url: "/contact/book-consultation",
      variant: "outline",
      isVisible: true,
    },
    contactEmail: "hello@navosys.in",
    contactPhone: null,
    contactLocation: "India",
    footerSummary: "Enterprise engineering and cloud solutions.",
    copyrightText: "© 2026 NAVOSYS. All rights reserved.",
    socialLinks: [],
    legalLinks: [],
    defaultSeoTitle: "NAVOSYS",
    defaultSeoDescription: "Enterprise technology services.",
    conversionConfig: DEFAULT_CONVERSION_CONFIG,
  },
  headerNav: [
    {
      label: "Services",
      url: "/services",
      order: 1,
      isVisible: true,
      isExternal: false,
      children: [],
    },
  ],
  footerColumns: [],
};

describe("Standalone Dynamic N Brand Marks & Favicon", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("includes exact standalone N SVG files in public/brand, app/icon.svg, and cms/seed-assets", () => {
    const webRoot = process.cwd();
    const expectedPaths = [
      path.join(webRoot, "public", "brand", "navosys-mark.svg"),
      path.join(webRoot, "public", "brand", "navosys-mark-dark.svg"),
      path.join(webRoot, "public", "brand", "navosys-favicon.svg"),
      path.join(webRoot, "app", "icon.svg"),
      path.resolve(webRoot, "..", "..", "cms", "seed-assets", "brand", "navosys-mark.svg"),
      path.resolve(webRoot, "..", "..", "cms", "seed-assets", "brand", "navosys-mark-dark.svg"),
      path.resolve(webRoot, "..", "..", "cms", "seed-assets", "brand", "navosys-favicon.svg"),
    ];

    for (const filePath of expectedPaths) {
      expect(existsSync(filePath)).toBe(true);
    }

    const markSvg = readFileSync(expectedPaths[0], "utf8");
    const faviconSvg = readFileSync(expectedPaths[2], "utf8");

    expect(markSvg).toContain('viewBox="0 0 741.8 344"');
    expect(faviconSvg).toContain('rx="232"');
    expect(faviconSvg).toContain('viewBox="0 0 1000 1000"');
  });

  it("defaults brandMark, brandMarkDark, and rounded-square SVG favicon in normalizeGlobalSettings", () => {
    const normalizedFallback = normalizeGlobalSettings(null);
    expect(normalizedFallback.brandMark?.url).toBe("/brand/navosys-mark.svg");
    expect(normalizedFallback.brandMarkDark?.url).toBe(
      "/brand/navosys-mark-dark.svg"
    );
    expect(normalizedFallback.favicon?.url).toBe("/brand/navosys-favicon.svg");

    vi.stubEnv("STRAPI_URL", "https://cms.navosys.in");
    const normalizedFromCms = normalizeGlobalSettings({
      siteName: "NAVOSYS",
      brandMark: {
        url: "/uploads/navosys_mark.svg",
        alternativeText: "NAVOSYS brand mark",
        width: 742,
        height: 344,
      },
      brandMarkDark: {
        url: "/uploads/navosys_mark_dark.svg",
        alternativeText: "NAVOSYS dark brand mark",
        width: 742,
        height: 344,
      },
      favicon: {
        url: "/uploads/navosys_favicon.svg",
        alternativeText: "NAVOSYS icon",
        width: 1000,
        height: 1000,
      },
    });

    expect(normalizedFromCms.brandMark?.url).toBe(
      "https://cms.navosys.in/uploads/navosys_mark.svg"
    );
    expect(normalizedFromCms.brandMarkDark?.url).toBe(
      "https://cms.navosys.in/uploads/navosys_mark_dark.svg"
    );
    expect(normalizedFromCms.favicon?.url).toBe(
      "https://cms.navosys.in/uploads/navosys_favicon.svg"
    );
  });

  it("exposes Mist Blue web manifest icons referencing the favicon badge and standalone N mark", () => {
    const webManifest = manifest();
    expect(webManifest.background_color).toBe("#F5F8FB");
    expect(webManifest.theme_color).toBe("#253B53");
    expect(webManifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/brand/navosys-favicon.svg" }),
        expect.objectContaining({ src: "/brand/navosys-mark.svg" }),
      ])
    );
  });

  it("renders standalone N mark in mobile header drawer, sticky conversion bar, footer, and 404 page", () => {
    const { container: headerContainer } = render(
      <Header layout={MOCK_LAYOUT} />
    );
    const toggle = screen.getByRole("button", { name: /open navigation menu/i });
    fireEvent.click(toggle);

    expect(
      headerContainer.querySelector('img[src="/brand/navosys-mark.svg"]')
    ).not.toBeNull();

    const { container: stickyContainer } = render(
      <StickyConversionBar
        config={DEFAULT_CONVERSION_CONFIG}
        brandMark={DEFAULT_BRAND_MARK_LIGHT}
        forceVisible
      />
    );
    expect(
      stickyContainer.querySelector('img[src="/brand/navosys-mark.svg"]')
    ).not.toBeNull();

    const { container: footerContainer } = render(
      <Footer layout={MOCK_LAYOUT} />
    );
    expect(
      footerContainer.querySelector('img[src="/brand/navosys-mark-dark.svg"]')
    ).not.toBeNull();

    const { container: notFoundContainer } = render(<NotFound />);
    expect(
      notFoundContainer.querySelector('img[src="/brand/navosys-mark.svg"]')
    ).not.toBeNull();
  });
});
