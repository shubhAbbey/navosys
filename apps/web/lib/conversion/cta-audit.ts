import type { CmsCta, CmsPageSection } from "@/types/cms";

export const DEFAULT_CONVERSION_EXCLUDED_PATHS = [
  "/contact",
  "/privacy",
  "/terms",
  "/cookie-policy",
  "/legal",
  "/careers",
] as const;

export const DEFAULT_CONVERSION_EXCLUDED_PAGE_TYPES = [
  "contact",
  "legal",
  "careers",
] as const;

export function normalizeAuditPath(pathname: string | null | undefined): string {
  if (!pathname) {
    return "/";
  }
  const withoutQuery = pathname.split(/[?#]/)[0] || "/";
  const trimmed = withoutQuery.trim();
  if (!trimmed || trimmed === "/") {
    return "/";
  }
  const prefixed = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return prefixed.replace(/\/+$/, "") || "/";
}

export interface ConversionSuppressionInput {
  pathname?: string | null;
  pageType?: string | null;
  excludedPaths?: string[] | null;
  excludedPageTypes?: string[] | null;
}

/**
 * Determines whether pervasive conversion UI (sticky desktop card, mobile CTA bar,
 * or injected end-of-page conversion blocks) must be suppressed on the active route.
 * Careers, legal, and contact/lead submission routes stay uncluttered.
 */
export function shouldSuppressConversionUi({
  pathname,
  pageType,
  excludedPaths,
  excludedPageTypes,
}: ConversionSuppressionInput): boolean {
  const blockedTypes =
    Array.isArray(excludedPageTypes) && excludedPageTypes.length > 0
      ? excludedPageTypes
      : [...DEFAULT_CONVERSION_EXCLUDED_PAGE_TYPES];

  if (pageType && blockedTypes.includes(pageType)) {
    return true;
  }

  const normalizedPath = normalizeAuditPath(pathname);
  const blockedPaths =
    Array.isArray(excludedPaths) && excludedPaths.length > 0
      ? excludedPaths
      : [...DEFAULT_CONVERSION_EXCLUDED_PATHS];

  return blockedPaths.some((prefix) => {
    const cleanPrefix = normalizeAuditPath(prefix);
    if (cleanPrefix === "/") {
      return normalizedPath === "/";
    }
    return (
      normalizedPath === cleanPrefix ||
      normalizedPath.startsWith(`${cleanPrefix}/`)
    );
  });
}

function slugifyTrackingSegment(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface CtaTrackingAttributes {
  "data-cta-id": string;
  "data-cta-placement": string;
  "data-cta-context"?: string;
}

/**
 * Generates deterministic tracking attributes for rendered CTA links and buttons
 * without introducing third-party telemetry bloat or overriding semantic roles.
 */
export function buildCtaTrackingProps(
  cta: Pick<CmsCta, "label" | "trackingId"> | null | undefined,
  placement: string,
  context?: string | null
): CtaTrackingAttributes {
  const fallbackId = slugifyTrackingSegment(
    `${placement}-${cta?.label || "action"}`
  );
  const ctaId = cta?.trackingId?.trim() || fallbackId || placement;

  return {
    "data-cta-id": ctaId,
    "data-cta-placement": placement,
    ...(context ? { "data-cta-context": context } : {}),
  };
}

/**
 * Checks whether CMS sections already include an explicit visible conversion CTA section
 * to avoid duplicating end-of-page conversion banners.
 */
export function hasExplicitConversionSection(
  sections: CmsPageSection[] | undefined
): boolean {
  if (!Array.isArray(sections)) {
    return false;
  }
  return sections.some(
    (section) =>
      section.isVisible !== false &&
      (section.__component === "sections.cta-banner" ||
        section.__component === "sections.form-placeholder")
  );
}
