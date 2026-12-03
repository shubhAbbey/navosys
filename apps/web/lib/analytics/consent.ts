import { isPrivacyOptOutEnabled } from "@/lib/telemetry/privacy-analytics";

export type AnalyticsConsentChoice = "granted" | "denied";

export const CONSENT_COOKIE_NAME = "navosys_consent";
export const CONSENT_EVENT_NAME = "navosys:consent-updated";
export const CONSENT_OPEN_BANNER_EVENT = "navosys:open-consent";
const CONSENT_MAX_AGE_SECONDS = 180 * 24 * 60 * 60; // 180 days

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

/**
 * Returns the visitor's analytics consent status.
 * Honors browser DNT / Global Privacy Control signals as an automatic denial.
 */
export function getConsentChoice(): AnalyticsConsentChoice | null {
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
