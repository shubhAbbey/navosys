import { hasAnalyticsConsent } from "./consent";

export const GA_MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/i;

export type GaEventName =
  | "page_view"
  | "service_page_view"
  | "contact_form_start"
  | "lead_form_submit"
  | "quotation_request"
  | "consultation_request"
  | "email_click"
  | "phone_click"
  | "whatsapp_click"
  | "utm_landing";

export type GaParamPrimitive = string | number | boolean;
export type GaEventParams = Record<string, GaParamPrimitive | null | undefined>;

const BLOCKED_PII_KEYS = new Set([
  "email",
  "workemail",
  "work_email",
  "phone",
  "mobile",
  "tel",
  "countrycode",
  "country_code",
  "fullname",
  "full_name",
  "name",
  "firstname",
  "lastname",
  "company",
  "message",
  "otp",
  "otpcode",
  "otp_code",
  "otptoken",
  "otp_token",
]);

const EMAIL_LIKE_VALUE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_LIKE_VALUE = /^\+?\d[\d\s\-().]{6,}$/;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let lastTrackedPageLocation: string | null = null;

export function resetGaTrackingStateForTests(): void {
  lastTrackedPageLocation = null;
}

export function getGaMeasurementId(
  overrideId?: string | null
): string | null {
  const raw = (overrideId ?? process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();
  if (!raw || !GA_MEASUREMENT_ID_PATTERN.test(raw)) {
    return null;
  }
  return raw.toUpperCase();
}

/**
 * Strips any potential PII keys or email/phone-looking string values from GA4 parameters.
 */
export function sanitizeGaEventParams(
  rawParams: GaEventParams | undefined
): Record<string, GaParamPrimitive> {
  if (!rawParams) {
    return {};
  }

  const clean: Record<string, GaParamPrimitive> = {};
  for (const [key, value] of Object.entries(rawParams)) {
    if (value === null || value === undefined || value === "") {
      continue;
    }

    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!normalizedKey || BLOCKED_PII_KEYS.has(normalizedKey)) {
      continue;
    }

    if (typeof value === "string") {
      const trimmed = value.trim().slice(0, 120);
      if (
        !trimmed ||
        EMAIL_LIKE_VALUE.test(trimmed) ||
        PHONE_LIKE_VALUE.test(trimmed)
      ) {
        continue;
      }
      clean[normalizedKey] = trimmed;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      clean[normalizedKey] = value;
    } else if (typeof value === "boolean") {
      clean[normalizedKey] = value;
    }
  }

  return clean;
}

function ensureGtagQueue(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
}

export function initGoogleConsentDefault(): void {
  if (typeof window === "undefined") {
    return;
  }
  ensureGtagQueue();
  window.gtag?.("consent", "default", {
    analytics_storage: hasAnalyticsConsent() ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

export function updateGoogleConsent(granted: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  ensureGtagQueue();
  window.gtag?.("consent", "update", {
    analytics_storage: granted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

export function configureGa4(measurementId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  ensureGtagQueue();
  window.gtag?.("js", new Date());
  window.gtag?.("config", measurementId, {
    send_page_view: false,
    anonymize_ip: true,
  });
}

export function trackGaEvent(
  eventName: GaEventName,
  params?: GaEventParams,
  options: { measurementId?: string | null } = {}
): boolean {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) {
    return false;
  }

  const measurementId = getGaMeasurementId(options.measurementId);
  if (!measurementId || typeof window.gtag !== "function") {
    return false;
  }

  const sanitized = sanitizeGaEventParams(params);
  window.gtag("event", eventName, sanitized);
  return true;
}

/**
 * Fires deduplicated GA4 `page_view` (and `service_page_view` on `/services/*` routes).
 */
export function trackGaPageView(
  params: {
    pagePath: string;
    pageLocation: string;
    pageTitle?: string;
    pageType?: string;
    source?: string | null;
    medium?: string | null;
    campaign?: string | null;
    content?: string | null;
    term?: string | null;
  },
  options: { measurementId?: string | null } = {}
): boolean {
  if (lastTrackedPageLocation === params.pageLocation) {
    return false;
  }

  const sent = trackGaEvent(
    "page_view",
    {
      page_path: params.pagePath,
      page_location: params.pageLocation,
      page_title: params.pageTitle,
      page_type: params.pageType,
      source: params.source,
      medium: params.medium,
      campaign: params.campaign,
      content: params.content,
      term: params.term,
    },
    options
  );

  if (sent) {
    lastTrackedPageLocation = params.pageLocation;

    if (params.pagePath.startsWith("/services/")) {
      const cleanPath = params.pagePath.split(/[?#]/)[0] || params.pagePath;
      const slug = cleanPath.replace(/^\/services\//, "").split("/")[0];
      if (slug) {
        trackGaEvent(
          "service_page_view",
          {
            page_path: params.pagePath,
            page_location: params.pageLocation,
            page_title: params.pageTitle,
            service_name: slug,
            source: params.source,
            medium: params.medium,
            campaign: params.campaign,
          },
          options
        );
      }
    }
  }

  return sent;
}
