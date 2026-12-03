export const STANDARD_UTM_SOURCES = [
  "linkedin",
  "facebook",
  "instagram",
  "google",
  "bing",
  "youtube",
  "newsletter",
  "email_outreach",
  "whatsapp",
  "upwork",
  "fiverr",
  "freelancer",
  "reddit",
  "quora",
  "qr_code",
] as const;

export const STANDARD_UTM_MEDIUMS = [
  "organic_social",
  "paid_social",
  "organic_search",
  "cpc",
  "ppc",
  "display",
  "organic_video",
  "paid_video",
  "email",
  "referral",
  "messaging",
  "offline",
  "affiliate",
  "other",
] as const;

export interface NormalizedUtmParams {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
}

export const NAVOSYS_PRODUCTION_ORIGIN = "https://navosys.in";
const UNSAFE_UTM_CHARS = /[<>"'`\u0000-\u001F\u007F]/g;

/**
 * Normalizes a single UTM parameter value consistently (lowercase, underscores for spaces,
 * strips HTML/control chars). Returns null when empty or malformed.
 */
export function normalizeUtmValue(
  raw: unknown,
  maxLength = 100
): string | null {
  if (typeof raw !== "string") {
    return null;
  }

  const cleaned = raw
    .replace(UNSAFE_UTM_CHARS, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLength);

  if (!cleaned || !/^[a-z0-9._-]+$/.test(cleaned)) {
    return null;
  }

  return cleaned;
}

export function extractNormalizedUtms(
  input: URLSearchParams | Record<string, string | string[] | undefined | null>
): NormalizedUtmParams {
  const pick = (key: string): string | null => {
    if (input instanceof URLSearchParams) {
      return normalizeUtmValue(input.get(key));
    }
    const raw = input[key];
    const single = Array.isArray(raw) ? raw[0] : raw;
    return normalizeUtmValue(single);
  };

  return {
    utm_source: pick("utm_source"),
    utm_medium: pick("utm_medium"),
    utm_campaign: pick("utm_campaign"),
    utm_content: pick("utm_content"),
    utm_term: pick("utm_term"),
  };
}

export function hasAnyUtm(utms: NormalizedUtmParams): boolean {
  return Boolean(
    utms.utm_source ||
      utms.utm_medium ||
      utms.utm_campaign ||
      utms.utm_content ||
      utms.utm_term
  );
}

export interface BuildTrackedUrlInput {
  destination: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  baseOrigin?: string;
}

export type BuildTrackedUrlResult =
  | {
      ok: true;
      url: string;
      isExternal: boolean;
      utms: NormalizedUtmParams;
      warnings: string[];
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Validates destination safety and appends normalized UTM parameters without duplicating keys
 * or destroying existing non-UTM query parameters.
 */
export function buildTrackedUtmUrl(
  input: BuildTrackedUrlInput
): BuildTrackedUrlResult {
  const baseOrigin = (
    input.baseOrigin?.trim() || NAVOSYS_PRODUCTION_ORIGIN
  ).replace(/\/+$/, "");
  const rawDest = input.destination.trim();

  if (!rawDest) {
    return { ok: false, error: "Destination URL or route path is required." };
  }

  if (
    /^(javascript|data|vbscript|file):/i.test(rawDest) ||
    rawDest.startsWith("//")
  ) {
    return { ok: false, error: "Unsafe destination URL scheme." };
  }

  let parsed: URL;
  try {
    parsed = rawDest.startsWith("/")
      ? new URL(rawDest, baseOrigin)
      : new URL(rawDest);
  } catch {
    return { ok: false, error: "Enter a valid route (/path) or https:// URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// URLs are supported." };
  }

  const normalizedSource = normalizeUtmValue(input.utmSource);
  const normalizedMedium = normalizeUtmValue(input.utmMedium);
  const normalizedCampaign = normalizeUtmValue(input.utmCampaign, 120);
  const normalizedContent = normalizeUtmValue(input.utmContent, 120);
  const normalizedTerm = normalizeUtmValue(input.utmTerm, 120);

  if (!normalizedSource) {
    return {
      ok: false,
      error: "utm_source is required and must contain valid characters.",
    };
  }
  if (!normalizedMedium) {
    return {
      ok: false,
      error: "utm_medium is required and must contain valid characters.",
    };
  }
  if (!normalizedCampaign) {
    return {
      ok: false,
      error: "utm_campaign is required and must contain valid characters.",
    };
  }

  // Remove any existing UTM parameters cleanly to avoid duplicates
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ]) {
    parsed.searchParams.delete(key);
  }

  parsed.searchParams.set("utm_source", normalizedSource);
  parsed.searchParams.set("utm_medium", normalizedMedium);
  parsed.searchParams.set("utm_campaign", normalizedCampaign);
  if (normalizedContent) {
    parsed.searchParams.set("utm_content", normalizedContent);
  }
  if (normalizedTerm) {
    parsed.searchParams.set("utm_term", normalizedTerm);
  }

  const baseHost = new URL(baseOrigin).hostname.toLowerCase();
  const destHost = parsed.hostname.toLowerCase();
  const isExternal =
    destHost !== baseHost &&
    destHost !== `www.${baseHost}` &&
    `www.${destHost}` !== baseHost;

  const warnings: string[] = [];
  if (isExternal) {
    warnings.push(
      `Destination points to external domain "${parsed.hostname}" outside NAVOSYS.`
    );
  }

  return {
    ok: true,
    url: parsed.toString(),
    isExternal,
    utms: {
      utm_source: normalizedSource,
      utm_medium: normalizedMedium,
      utm_campaign: normalizedCampaign,
      utm_content: normalizedContent,
      utm_term: normalizedTerm,
    },
    warnings,
  };
}
