import { isPrivacyOptOutEnabled } from "@/lib/telemetry/privacy-analytics";

export type AnalyticsConsentChoice = "granted" | "denied";
export type ConsentRegionMode = "strict" | "standard";

export const CONSENT_COOKIE_NAME = "navosys_consent";
export const CONSENT_REGION_COOKIE_NAME = "navosys_consent_region";
export const CONSENT_EVENT_NAME = "navosys:consent-updated";
export const CONSENT_OPEN_BANNER_EVENT = "navosys:open-consent";
const CONSENT_MAX_AGE_SECONDS = 180 * 24 * 60 * 60; // 180 days

/**
 * ISO 3166-1 alpha-2 country codes requiring strict prior opt-in consent
 * (EU/EEA 30 + UK + Switzerland + Gibraltar).
 */
export const STRICT_OPT_IN_COUNTRIES: ReadonlySet<string> = new Set([
  "AT",
  "BE",
  "BG",
  "CH",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GB",
  "GI",
  "GR",
  "HR",
  "HU",
  "IE",
  "IS",
  "IT",
  "LI",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "SE",
  "SI",
  "SK",
  "UK",
]);

export function requiresExplicitConsentForCountry(
  rawCountryCode: string | null | undefined
): boolean {
  if (!rawCountryCode || typeof rawCountryCode !== "string") {
    return false;
  }
  const normalized = rawCountryCode.trim().toUpperCase();
  if (!normalized || normalized === "XX" || normalized === "T1") {
    return false;
  }
  return STRICT_OPT_IN_COUNTRIES.has(normalized);
}

export function resolveConsentRegionMode(
  rawCountryCode: string | null | undefined
): ConsentRegionMode {
  return requiresExplicitConsentForCountry(rawCountryCode)
    ? "strict"
    : "standard";
}
function readCookieValue(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }
  const encodedPrefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(encodedPrefix)) {
      try {
        return decodeURIComponent(trimmed.slice(encodedPrefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function getConsentRegionMode(): ConsentRegionMode {
  if (typeof window === "undefined") {
    return "standard";
  }
  const region = readCookieValue(CONSENT_REGION_COOKIE_NAME);
  return region === "strict" ? "strict" : "standard";
}

/**
 * Returns only the visitor's explicit saved consent choice (or "denied" under DNT/GPC).
 */
export function getExplicitConsentChoice(): AnalyticsConsentChoice | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (isPrivacyOptOutEnabled()) {
    return "denied";
  }
  const stored = readCookieValue(CONSENT_COOKIE_NAME);
  if (stored === "granted" || stored === "denied") {
    return stored;
  }
  return null;
}

/**
 * Returns the effective analytics consent status for the current visitor.
 * Honors DNT/GPC and explicit opt-out everywhere; auto-grants in standard
 * (non-EEA/UK) regions when no opt-out was recorded.
 */
export function getConsentChoice(): AnalyticsConsentChoice | null {
  const explicit = getExplicitConsentChoice();
  if (explicit !== null) {
    return explicit;
  }
  if (typeof window === "undefined") {
    return null;
  }
  return getConsentRegionMode() === "standard" ? "granted" : null;
}

export function shouldShowConsentBanner(): boolean {
  if (typeof window === "undefined" || isPrivacyOptOutEnabled()) {
    return false;
  }
  if (getExplicitConsentChoice() !== null) {
    return false;
  }
  return getConsentRegionMode() === "strict";
}
export function hasAnalyticsConsent(): boolean {
  return getConsentChoice() === "granted";
}

/**
 * Persists first-party analytics consent preference without any personal identifiers.
 */
export function saveConsentChoice(choice: AnalyticsConsentChoice): void {
  if (typeof document === "undefined") {
    return;
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";

  try {
    document.cookie = `${encodeURIComponent(CONSENT_COOKIE_NAME)}=${encodeURIComponent(
      choice
    )}; Path=/; Max-Age=${CONSENT_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  } catch {
    // Graceful no-op when cookies are disabled
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<AnalyticsConsentChoice>(CONSENT_EVENT_NAME, {
        detail: choice,
      })
    );
  }
}
