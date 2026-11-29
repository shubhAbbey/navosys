export interface PrivacyAnalyticsEvent {
  type: "web_vital" | "cta_click";
  name: string;
  value?: number;
  rating?: string;
  ctaId?: string;
  placement?: string;
  context?: string;
  path: string;
  timestamp: string;
}

/**
 * Checks standard browser privacy signals (Do Not Track / Global Privacy Control).
 * Zero tracking beacons are transmitted if the visitor opts out.
 */
export function isPrivacyOptOutEnabled(): boolean {
  if (typeof navigator === "undefined") {
    return true;
  }

  const nav = navigator as Navigator & {
    globalPrivacyControl?: boolean;
    msDoNotTrack?: string;
  };
  const win =
    typeof window !== "undefined"
      ? (window as Window & { doNotTrack?: string })
      : undefined;

  if (nav.globalPrivacyControl === true) {
    return true;
  }

  const dnt = nav.doNotTrack || win?.doNotTrack || nav.msDoNotTrack;
  return dnt === "1" || dnt === "yes";
}

export function isValidAnalyticsEndpoint(
  endpoint: string | null | undefined
): endpoint is string {
  if (!endpoint) {
    return false;
  }
  const trimmed = endpoint.trim();
  return trimmed.startsWith("/") || /^https?:\/\//i.test(trimmed);
}

/**
 * Dispatches lightweight, cookieless, non-PII Core Web Vitals or CTA interaction telemetry
 * only when NEXT_PUBLIC_ANALYTICS_ENDPOINT is configured and the user has not enabled DNT/GPC.
 */
export function sendPrivacyAnalyticsEvent(
  event: Omit<PrivacyAnalyticsEvent, "timestamp">,
  endpointOverride?: string | null
): boolean {
  if (isPrivacyOptOutEnabled()) {
    return false;
  }

  const endpoint =
    endpointOverride ?? process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT?.trim();
  if (!isValidAnalyticsEndpoint(endpoint)) {
    return false;
  }

  const body = JSON.stringify({
    ...event,
    timestamp: new Date().toISOString(),
  });

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    return navigator.sendBeacon(endpoint, blob);
  }

  if (typeof fetch === "function") {
    void fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
    return true;
  }

  return false;
}
