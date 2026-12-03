import {
  ATTRIBUTION_COOKIE_NAME,
  ATTRIBUTION_SCHEMA_VERSION,
  type AttributionTouch,
  parseReferrerInfo,
  sanitizeServerAttributionSnapshot,
} from "./attribution";
import { normalizeUtmValue } from "./utm";

function readCookieFromHeader(
  cookieHeader: string | null,
  name: string
): string | null {
  if (!cookieHeader) {
    return null;
  }
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export interface ResolvedServerLeadAttribution {
  schemaVersion: string;
  landingPage: string | null;
  initialReferrer: string | null;
  firstTouchAttribution: AttributionTouch | null;
  latestTouchAttribution: AttributionTouch | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
}

/**
 * Resolves and validates first-party attribution server-side from submitted payload,
 * attribution cookie fallback, and direct form UTM parameters without ever throwing.
 */
export function resolveServerLeadAttribution(params: {
  request: Request;
  rawAttribution: unknown;
  directUtms: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
    utmContent?: string;
  };
  sourcePath: string;
  referrer?: string;
}): ResolvedServerLeadAttribution {
  let snapshot = sanitizeServerAttributionSnapshot(params.rawAttribution);

  if (!snapshot.firstTouch && !snapshot.latestTouch) {
    const cookieRaw = readCookieFromHeader(
      params.request.headers.get("cookie"),
      ATTRIBUTION_COOKIE_NAME
    );
    if (cookieRaw) {
      try {
        snapshot = sanitizeServerAttributionSnapshot(JSON.parse(cookieRaw));
      } catch {
        // Ignore malformed cookie safely
      }
    }
  }

  const directSource = normalizeUtmValue(params.directUtms.utmSource);
  const directMedium = normalizeUtmValue(params.directUtms.utmMedium);
  const directCampaign = normalizeUtmValue(params.directUtms.utmCampaign, 120);
  const directTerm = normalizeUtmValue(params.directUtms.utmTerm, 120);
  const directContent = normalizeUtmValue(params.directUtms.utmContent, 120);
  const hasDirectUtms = Boolean(
    directSource ||
      directMedium ||
      directCampaign ||
      directTerm ||
      directContent
  );

  let firstTouch = snapshot.firstTouch;
  let latestTouch = snapshot.latestTouch;

  if (hasDirectUtms && !latestTouch) {
    const refInfo = parseReferrerInfo(params.referrer);
    latestTouch = {
      utm_source: directSource,
      utm_medium: directMedium,
      utm_campaign: directCampaign,
      utm_content: directContent,
      utm_term: directTerm,
      traffic_category: "utm_campaign",
      landing_page: params.sourcePath || "/contact",
      landing_page_url: params.sourcePath || "/contact",
      referrer: refInfo.referrer,
      referrer_domain: refInfo.referrerDomain,
      timestamp: new Date().toISOString(),
    };
  }

  if (!firstTouch && latestTouch) {
    firstTouch = latestTouch;
  }

  const primaryUtmTouch = latestTouch ?? firstTouch;

  return {
    schemaVersion: snapshot.schemaVersion || ATTRIBUTION_SCHEMA_VERSION,
    landingPage:
      firstTouch?.landing_page ||
      latestTouch?.landing_page ||
      params.sourcePath ||
      null,
    initialReferrer:
      snapshot.initialReferrer ||
      firstTouch?.referrer ||
      parseReferrerInfo(params.referrer).referrer ||
      null,
    firstTouchAttribution: firstTouch,
    latestTouchAttribution: latestTouch,
    utmSource:
      directSource ?? primaryUtmTouch?.utm_source ?? null,
    utmMedium:
      directMedium ?? primaryUtmTouch?.utm_medium ?? null,
    utmCampaign:
      directCampaign ?? primaryUtmTouch?.utm_campaign ?? null,
    utmTerm: directTerm ?? primaryUtmTouch?.utm_term ?? null,
    utmContent:
      directContent ?? primaryUtmTouch?.utm_content ?? null,
  };
}
