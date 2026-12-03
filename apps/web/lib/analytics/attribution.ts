import { hasAnalyticsConsent } from "./consent";
import {
  extractNormalizedUtms,
  hasAnyUtm,
  normalizeUtmValue,
} from "./utm";

export const ATTRIBUTION_COOKIE_NAME = "navosys_attr";
export const ATTRIBUTION_SCHEMA_VERSION = "1.0" as const;
const DEFAULT_ATTRIBUTION_WINDOW_DAYS = 90;

export type TrafficCategory =
  | "utm_campaign"
  | "organic_search"
  | "referral"
  | "direct"
  | "unknown";

export interface AttributionTouch {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  traffic_category: TrafficCategory;
  landing_page: string;
  landing_page_url: string;
  referrer: string | null;
  referrer_domain: string | null;
  timestamp: string;
}

export interface AttributionState {
  attribution_schema_version: typeof ATTRIBUTION_SCHEMA_VERSION;
  initial_referrer: string | null;
  first_touch: AttributionTouch | null;
  latest_touch: AttributionTouch | null;
  expires_at: string;
}

const RECOGNIZED_SEARCH_ENGINES = [
  "google.",
  "bing.com",
  "duckduckgo.com",
  "search.yahoo.com",
  "yahoo.com",
  "baidu.com",
  "yandex.",
  "ecosia.org",
  "search.brave.com",
];

let transientInMemoryState: AttributionState | null = null;

export function resetTransientAttributionForTests(): void {
  transientInMemoryState = null;
}

export function getAttributionWindowDays(overrideDays?: number): number {
  if (
    typeof overrideDays === "number" &&
    Number.isFinite(overrideDays) &&
    overrideDays > 0
  ) {
    return Math.min(Math.round(overrideDays), 365);
  }
  const envVal = Number(process.env.NEXT_PUBLIC_ATTRIBUTION_WINDOW_DAYS);
  if (Number.isFinite(envVal) && envVal >= 1 && envVal <= 365) {
    return Math.round(envVal);
  }
  return DEFAULT_ATTRIBUTION_WINDOW_DAYS;
}

function stripSensitiveQueryParams(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const key of [
      "token",
      "secret",
      "otp",
      "otpCode",
      "password",
      "email",
      "phone",
    ]) {
      parsed.searchParams.delete(key);
    }
    return parsed.toString().slice(0, 500);
  } catch {
    return rawUrl.slice(0, 500);
  }
}

export function parseReferrerInfo(
  rawReferrer: string | null | undefined,
  currentHost?: string | null
): {
  referrer: string | null;
  referrerDomain: string | null;
  isInternal: boolean;
  isSearchEngine: boolean;
} {
  if (!rawReferrer || !rawReferrer.trim()) {
    return {
      referrer: null,
      referrerDomain: null,
      isInternal: false,
      isSearchEngine: false,
    };
  }

  try {
    const parsed = new URL(rawReferrer.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        referrer: null,
        referrerDomain: null,
        isInternal: false,
        isSearchEngine: false,
      };
    }

    const host = parsed.hostname.toLowerCase();
    const cleanCurrent = (currentHost || "").toLowerCase();
    const isInternal =
      Boolean(cleanCurrent) &&
      (host === cleanCurrent ||
        host === `www.${cleanCurrent}` ||
        `www.${host}` === cleanCurrent);

    const isSearchEngine = RECOGNIZED_SEARCH_ENGINES.some(
      (pattern) => host === pattern || host.includes(pattern)
    );

    return {
      referrer: stripSensitiveQueryParams(parsed.toString()),
      referrerDomain: host,
      isInternal,
      isSearchEngine,
    };
  } catch {
    return {
      referrer: null,
      referrerDomain: null,
      isInternal: false,
      isSearchEngine: false,
    };
  }
}

function readAttributionCookie(): AttributionState | null {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }
  const prefix = `${encodeURIComponent(ATTRIBUTION_COOKIE_NAME)}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(prefix)) continue;
    try {
      const parsed = JSON.parse(
        decodeURIComponent(trimmed.slice(prefix.length))
      ) as AttributionState;
      if (
        !parsed ||
        parsed.attribution_schema_version !== ATTRIBUTION_SCHEMA_VERSION
      ) {
        return null;
      }
      if (parsed.expires_at && Date.parse(parsed.expires_at) <= Date.now()) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

function writeAttributionCookie(state: AttributionState, windowDays: number): void {
  if (typeof document === "undefined" || !hasAnalyticsConsent()) {
    return;
  }

  const maxAgeSeconds = windowDays * 24 * 60 * 60;
  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";

  try {
    document.cookie = `${encodeURIComponent(
      ATTRIBUTION_COOKIE_NAME
    )}=${encodeURIComponent(
      JSON.stringify(state)
    )}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
  } catch {
    // Degrade gracefully when storage/cookies are unavailable
  }
}

export function getStoredAttribution(nowMs = Date.now()): AttributionState | null {
  if (hasAnalyticsConsent()) {
    const fromCookie = readAttributionCookie();
    if (fromCookie) {
      if (Date.parse(fromCookie.expires_at) > nowMs) {
        transientInMemoryState = fromCookie;
        return fromCookie;
      }
      return null;
    }
  }

  if (
    transientInMemoryState &&
    Date.parse(transientInMemoryState.expires_at) > nowMs
  ) {
    return transientInMemoryState;
  }

  return null;
}

export function flushAttributionOnConsentGrant(windowDays?: number): void {
  if (!hasAnalyticsConsent() || !transientInMemoryState) {
    return;
  }
  writeAttributionCookie(
    transientInMemoryState,
    getAttributionWindowDays(windowDays)
  );
}

/**
 * Evaluates an incoming page visit against attribution precedence rules:
 * 1. Valid UTM visit updates `latest_touch` and initializes `first_touch` if absent.
 * 2. External non-UTM referrer initializes `first_touch` if absent and updates `latest_touch`
 *    unless internal navigation; keeps UTMs null cleanly without fabricating campaign names.
 * 3. Direct visits never erase pre-existing `first_touch` or `latest_touch` attribution.
 * 4. Internal navigation never creates or overwrites acquisition attribution.
 */
export function recordAttributionVisit(input: {
  pagePath: string;
  fullUrl: string;
  searchParams: URLSearchParams;
  rawReferrer?: string | null;
  currentHost?: string | null;
  nowMs?: number;
  windowDays?: number;
}): {
  state: AttributionState;
  isNewUtmLanding: boolean;
} {
  const nowMs = input.nowMs ?? Date.now();
  const windowDays = getAttributionWindowDays(input.windowDays);
  const nowIso = new Date(nowMs).toISOString();
  const expiresIso = new Date(
    nowMs + windowDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const existing = getStoredAttribution(nowMs);
  const utms = extractNormalizedUtms(input.searchParams);
  const hasUtmParams = hasAnyUtm(utms);
  const refInfo = parseReferrerInfo(input.rawReferrer, input.currentHost);
  const cleanLandingUrl = stripSensitiveQueryParams(input.fullUrl);
  const cleanLandingPage = input.pagePath.split(/[?#]/)[0] || "/";

  // Internal navigation with no UTMs must never alter existing attribution
  if (!hasUtmParams && refInfo.isInternal && existing) {
    return { state: existing, isNewUtmLanding: false };
  }

  let trafficCategory: TrafficCategory = "direct";
  if (hasUtmParams) {
    trafficCategory = "utm_campaign";
  } else if (refInfo.isSearchEngine) {
    trafficCategory = "organic_search";
  } else if (refInfo.referrer && !refInfo.isInternal) {
    trafficCategory = "referral";
  }

  const incomingTouch: AttributionTouch = {
    utm_source: utms.utm_source,
    utm_medium: utms.utm_medium,
    utm_campaign: utms.utm_campaign,
    utm_content: utms.utm_content,
    utm_term: utms.utm_term,
    traffic_category: trafficCategory,
    landing_page: cleanLandingPage,
    landing_page_url: cleanLandingUrl,
    referrer: refInfo.referrer,
    referrer_domain: refInfo.referrerDomain,
    timestamp: nowIso,
  };

  if (!existing) {
    const created: AttributionState = {
      attribution_schema_version: ATTRIBUTION_SCHEMA_VERSION,
      initial_referrer: refInfo.referrer,
      first_touch: incomingTouch,
      latest_touch: incomingTouch,
      expires_at: expiresIso,
    };
    transientInMemoryState = created;
    writeAttributionCookie(created, windowDays);
    return { state: created, isNewUtmLanding: hasUtmParams };
  }

  // Subsequent visit with valid UTMs updates latest_touch while preserving first_touch
  if (hasUtmParams) {
    const prevLatest = existing.latest_touch;
    const isDifferentCampaign =
      !prevLatest ||
      prevLatest.utm_source !== incomingTouch.utm_source ||
      prevLatest.utm_medium !== incomingTouch.utm_medium ||
      prevLatest.utm_campaign !== incomingTouch.utm_campaign ||
      prevLatest.utm_content !== incomingTouch.utm_content ||
      prevLatest.utm_term !== incomingTouch.utm_term;

    const updated: AttributionState = {
      ...existing,
      first_touch: existing.first_touch ?? incomingTouch,
      latest_touch: incomingTouch,
      expires_at: expiresIso,
    };
    transientInMemoryState = updated;
    writeAttributionCookie(updated, windowDays);
    return { state: updated, isNewUtmLanding: isDifferentCampaign };
  }

  // Identifiable external referrer (organic search or external referral) updates latest_touch
  // only if we did not receive empty/direct traffic; never overwrites first_touch.
  if (trafficCategory === "organic_search" || trafficCategory === "referral") {
    const updated: AttributionState = {
      ...existing,
      first_touch: existing.first_touch ?? incomingTouch,
      latest_touch: incomingTouch,
      expires_at: expiresIso,
    };
    transientInMemoryState = updated;
    writeAttributionCookie(updated, windowDays);
    return { state: updated, isNewUtmLanding: false };
  }

  // Direct visit preserves both first_touch and latest_touch unchanged
  return { state: existing, isNewUtmLanding: false };
}

function sanitizeTouchFromClient(raw: unknown): AttributionTouch | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const landingPageRaw =
    typeof obj.landing_page === "string" ? obj.landing_page.trim() : "";
  const landingPage =
    landingPageRaw.startsWith("/") && !landingPageRaw.startsWith("//")
      ? landingPageRaw.split(/[?#]/)[0].slice(0, 200) || "/"
      : "/";

  const rawCategory = obj.traffic_category;
  const validCategories = new Set<TrafficCategory>([
    "utm_campaign",
    "organic_search",
    "referral",
    "direct",
    "unknown",
  ]);
  const traffic_category: TrafficCategory =
    typeof rawCategory === "string" &&
    validCategories.has(rawCategory as TrafficCategory)
      ? (rawCategory as TrafficCategory)
      : "unknown";

  const timestampRaw =
    typeof obj.timestamp === "string" && !Number.isNaN(Date.parse(obj.timestamp))
      ? new Date(obj.timestamp).toISOString()
      : new Date().toISOString();

  const refInfo = parseReferrerInfo(
    typeof obj.referrer === "string" ? obj.referrer : null
  );

  return {
    utm_source: normalizeUtmValue(obj.utm_source),
    utm_medium: normalizeUtmValue(obj.utm_medium),
    utm_campaign: normalizeUtmValue(obj.utm_campaign, 120),
    utm_content: normalizeUtmValue(obj.utm_content, 120),
    utm_term: normalizeUtmValue(obj.utm_term, 120),
    traffic_category,
    landing_page: landingPage,
    landing_page_url:
      typeof obj.landing_page_url === "string"
        ? stripSensitiveQueryParams(obj.landing_page_url)
        : landingPage,
    referrer: refInfo.referrer,
    referrer_domain: refInfo.referrerDomain,
    timestamp: timestampRaw,
  };
}

/**
 * Validates and normalizes client-submitted attribution snapshots server-side so
 * malformed, oversized, or XSS-tainted payloads are rejected safely without breaking lead capture.
 */
export function sanitizeServerAttributionSnapshot(raw: unknown): {
  schemaVersion: string;
  firstTouch: AttributionTouch | null;
  latestTouch: AttributionTouch | null;
  initialReferrer: string | null;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      schemaVersion: ATTRIBUTION_SCHEMA_VERSION,
      firstTouch: null,
      latestTouch: null,
      initialReferrer: null,
    };
  }

  const obj = raw as Record<string, unknown>;
  const firstTouch = sanitizeTouchFromClient(obj.first_touch);
  const latestTouch = sanitizeTouchFromClient(obj.latest_touch);
  const refInfo = parseReferrerInfo(
    typeof obj.initial_referrer === "string" ? obj.initial_referrer : null
  );

  return {
    schemaVersion: ATTRIBUTION_SCHEMA_VERSION,
    firstTouch,
    latestTouch,
    initialReferrer: refInfo.referrer ?? firstTouch?.referrer ?? null,
  };
}
