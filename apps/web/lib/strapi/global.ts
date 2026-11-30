import type {
  CmsConversionConfig,
  CmsFooterColumn,
  CmsMedia,
  CmsNavItem,
  CmsSocialLink,
  GlobalSettings,
  NavigationMenu,
  SiteLayoutData,
} from "@/types/cms";
import {
  DEFAULT_CONVERSION_EXCLUDED_PAGE_TYPES,
  DEFAULT_CONVERSION_EXCLUDED_PATHS,
} from "@/lib/conversion/cta-audit";
import { fetchStrapi, resolveStrapiMediaUrl } from "./client";

interface StrapiSingleResponse<T> {
  data: T | null;
}

interface StrapiCollectionResponse<T> {
  data: T[];
}

export const DEFAULT_MASTER_LOGO_LIGHT: CmsMedia = {
  url: "/brand/navosys-master-logo.svg",
  alternativeText: "NAVOSYS — Build. Automate. Scale.",
  width: 2009,
  height: 344,
  mime: "image/svg+xml",
};

export const DEFAULT_MASTER_LOGO_DARK: CmsMedia = {
  url: "/brand/navosys-master-logo-dark.svg",
  alternativeText: "NAVOSYS — Build. Automate. Scale.",
  width: 2009,
  height: 344,
  mime: "image/svg+xml",
};

export const DEFAULT_BRAND_MARK_LIGHT: CmsMedia = {
  url: "/brand/navosys-mark.svg",
  alternativeText: "NAVOSYS brand mark",
  width: 742,
  height: 344,
  mime: "image/svg+xml",
};

export const DEFAULT_BRAND_MARK_DARK: CmsMedia = {
  url: "/brand/navosys-mark-dark.svg",
  alternativeText: "NAVOSYS brand mark",
  width: 742,
  height: 344,
  mime: "image/svg+xml",
};

export const DEFAULT_FAVICON_SVG: CmsMedia = {
  url: "/brand/navosys-favicon.svg",
  alternativeText: "NAVOSYS icon",
  width: 1000,
  height: 1000,
  mime: "image/svg+xml",
};

export const DEFAULT_CONVERSION_CONFIG: CmsConversionConfig = {
  stickyEnabled: true,
  mobileBarEnabled: true,
  dismissible: true,
  scrollThresholdPx: 320,
  eyebrow: "Start a Project",
  headline: "Ready to scope your engineering roadmap?",
  primaryCta: {
    label: "Get a Quote",
    url: "/contact/get-quote",
    variant: "primary",
    isVisible: true,
    trackingId: "sticky-get-quote",
  },
  secondaryCta: {
    label: "Book a Consultation",
    url: "/contact/book-consultation",
    variant: "outline",
    isVisible: true,
    trackingId: "sticky-book-consultation",
  },
  excludedPaths: [...DEFAULT_CONVERSION_EXCLUDED_PATHS],
  excludedPageTypes: [...DEFAULT_CONVERSION_EXCLUDED_PAGE_TYPES],
  enableOverviewEndCta: true,
};

const FALLBACK_GLOBAL_SETTINGS: GlobalSettings = {
  siteName: "NAVOSYS",
  tagline: "Building What's Next.",
  siteUrl: null,
  logoLight: DEFAULT_MASTER_LOGO_LIGHT,
  logoDark: DEFAULT_MASTER_LOGO_DARK,
  brandMark: DEFAULT_BRAND_MARK_LIGHT,
  brandMarkDark: DEFAULT_BRAND_MARK_DARK,
  favicon: DEFAULT_FAVICON_SVG,
  announcement: null,
  primaryCta: {
    label: "Get a Quote",
    url: "/contact/get-quote",
    variant: "primary",
    isVisible: true,
    trackingId: "header-get-quote",
  },
  secondaryCta: {
    label: "Book a Consultation",
    url: "/contact/book-consultation",
    variant: "outline",
    isVisible: true,
    trackingId: "header-book-consultation",
  },
  contactEmail: null,
  contactPhone: null,
  contactLocation: null,
  footerSummary: null,
  copyrightText: "© 2026 NAVOSYS. All rights reserved.",
  socialLinks: [],
  legalLinks: [
    {
      label: "Privacy Policy",
      url: "/privacy",
      isExternal: false,
      openInNewTab: false,
    },
    {
      label: "Terms of Service",
      url: "/terms",
      isExternal: false,
      openInNewTab: false,
    },
  ],
  defaultSeoTitle: "NAVOSYS — Technical Foundation",
  defaultSeoDescription:
    "Phase 04 Strapi-backed global settings, navigation, and footer shell.",
};

function normalizeMedia(media: CmsMedia | null | undefined): CmsMedia | null {
  if (!media?.url) {
    return null;
  }
  const resolved = resolveStrapiMediaUrl(media.url);
  if (!resolved) {
    return null;
  }
  return {
    ...media,
    url: resolved,
  };
}

function sortByOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function normalizeNavItems(items: CmsNavItem[] | undefined): CmsNavItem[] {
  if (!Array.isArray(items)) {
    return [];
  }
  return sortByOrder(items)
    .filter((item) => item.isVisible !== false)
    .map((item) => ({
      ...item,
      children: Array.isArray(item.children)
        ? sortByOrder(item.children).filter(
            (child) => child.isVisible !== false
          )
        : [],
    }));
}

function normalizeFooterColumns(
  columns: CmsFooterColumn[] | undefined
): CmsFooterColumn[] {
  if (!Array.isArray(columns)) {
    return [];
  }
  return sortByOrder(columns)
    .filter((column) => column.isVisible !== false)
    .map((column) => ({
      ...column,
      links: Array.isArray(column.links) ? column.links : [],
    }));
}

function normalizeSocialLinks(
  links: CmsSocialLink[] | undefined
): CmsSocialLink[] {
  if (!Array.isArray(links)) {
    return [];
  }
  return sortByOrder(links);
}

function normalizeConversionConfig(
  raw: Partial<CmsConversionConfig> | null | undefined
): CmsConversionConfig {
  if (!raw) {
    return DEFAULT_CONVERSION_CONFIG;
  }

  return {
    stickyEnabled: raw.stickyEnabled ?? DEFAULT_CONVERSION_CONFIG.stickyEnabled,
    mobileBarEnabled:
      raw.mobileBarEnabled ?? DEFAULT_CONVERSION_CONFIG.mobileBarEnabled,
    dismissible: raw.dismissible ?? DEFAULT_CONVERSION_CONFIG.dismissible,
    scrollThresholdPx:
      typeof raw.scrollThresholdPx === "number" && raw.scrollThresholdPx >= 0
        ? raw.scrollThresholdPx
        : DEFAULT_CONVERSION_CONFIG.scrollThresholdPx,
    eyebrow: raw.eyebrow ?? DEFAULT_CONVERSION_CONFIG.eyebrow,
    headline: raw.headline ?? DEFAULT_CONVERSION_CONFIG.headline,
    primaryCta: raw.primaryCta ?? DEFAULT_CONVERSION_CONFIG.primaryCta,
    secondaryCta: raw.secondaryCta ?? DEFAULT_CONVERSION_CONFIG.secondaryCta,
    excludedPaths:
      Array.isArray(raw.excludedPaths) && raw.excludedPaths.length > 0
        ? raw.excludedPaths
        : DEFAULT_CONVERSION_CONFIG.excludedPaths,
    excludedPageTypes:
      Array.isArray(raw.excludedPageTypes) && raw.excludedPageTypes.length > 0
        ? raw.excludedPageTypes
        : DEFAULT_CONVERSION_CONFIG.excludedPageTypes,
    enableOverviewEndCta:
      raw.enableOverviewEndCta ??
      DEFAULT_CONVERSION_CONFIG.enableOverviewEndCta,
  };
}

export function normalizeGlobalSettings(
  raw: Partial<GlobalSettings> | null | undefined
): GlobalSettings {
  if (!raw) {
    return FALLBACK_GLOBAL_SETTINGS;
  }

  return {
    siteName: raw.siteName || FALLBACK_GLOBAL_SETTINGS.siteName,
    tagline: raw.tagline ?? FALLBACK_GLOBAL_SETTINGS.tagline,
    siteUrl: raw.siteUrl ?? null,
    logoLight: normalizeMedia(raw.logoLight) ?? DEFAULT_MASTER_LOGO_LIGHT,
    logoDark: normalizeMedia(raw.logoDark) ?? DEFAULT_MASTER_LOGO_DARK,
    brandMark: normalizeMedia(raw.brandMark) ?? DEFAULT_BRAND_MARK_LIGHT,
    brandMarkDark:
      normalizeMedia(raw.brandMarkDark) ?? DEFAULT_BRAND_MARK_DARK,
    favicon: normalizeMedia(raw.favicon) ?? DEFAULT_FAVICON_SVG,
    announcement: raw.announcement ?? null,
    primaryCta: raw.primaryCta ?? FALLBACK_GLOBAL_SETTINGS.primaryCta,
    secondaryCta: raw.secondaryCta ?? FALLBACK_GLOBAL_SETTINGS.secondaryCta,
    contactEmail: raw.contactEmail ?? null,
    contactPhone: raw.contactPhone ?? null,
    contactLocation: raw.contactLocation ?? null,
    footerSummary: raw.footerSummary ?? null,
    copyrightText:
      raw.copyrightText || FALLBACK_GLOBAL_SETTINGS.copyrightText,
    socialLinks: normalizeSocialLinks(raw.socialLinks),
    legalLinks: Array.isArray(raw.legalLinks)
      ? raw.legalLinks
      : FALLBACK_GLOBAL_SETTINGS.legalLinks,
    defaultSeoTitle:
      raw.defaultSeoTitle ?? FALLBACK_GLOBAL_SETTINGS.defaultSeoTitle,
    defaultSeoDescription:
      raw.defaultSeoDescription ??
      FALLBACK_GLOBAL_SETTINGS.defaultSeoDescription,
    conversionConfig: normalizeConversionConfig(raw.conversionConfig),
  };
}

const GLOBAL_SETTING_QUERY =
  "/api/global-setting?populate[logoLight]=true&populate[logoDark]=true&populate[brandMark]=true&populate[brandMarkDark]=true&populate[favicon]=true&populate[announcement]=true&populate[primaryCta]=true&populate[secondaryCta]=true&populate[socialLinks]=true&populate[legalLinks]=true&populate[conversionConfig][populate][primaryCta]=true&populate[conversionConfig][populate][secondaryCta]=true";

const NAVIGATION_MENUS_QUERY =
  "/api/navigation-menus?populate[items][populate]=children&populate[footerColumns][populate]=links";

export async function getGlobalLayoutData(): Promise<SiteLayoutData> {
  const [globalResponse, menusResponse] = await Promise.all([
    fetchStrapi<StrapiSingleResponse<GlobalSettings>>(GLOBAL_SETTING_QUERY, {
      tags: ["global-setting"],
    }),
    fetchStrapi<StrapiCollectionResponse<NavigationMenu>>(
      NAVIGATION_MENUS_QUERY,
      {
        tags: ["navigation-menu"],
      }
    ),
  ]);

  const hasCmsGlobal = Boolean(globalResponse?.data);
  const menus = Array.isArray(menusResponse?.data) ? menusResponse.data : [];

  const headerMenu = menus.find((menu) => menu.key === "header");
  const footerMenu = menus.find((menu) => menu.key === "footer");

  return {
    global: normalizeGlobalSettings(globalResponse?.data),
    headerNav: normalizeNavItems(headerMenu?.items),
    footerColumns: normalizeFooterColumns(footerMenu?.footerColumns),
    source: hasCmsGlobal || menus.length > 0 ? "cms" : "fallback",
  };
}
