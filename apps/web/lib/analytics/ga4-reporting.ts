import { createSign } from "node:crypto";

export interface Ga4OverviewMetrics {
  totalUsers: number;
  sessions: number;
  screenPageViews: number;
  engagedSessions: number;
}

export interface Ga4SourceMediumRow {
  source: string;
  medium: string;
  sessions: number;
  totalUsers: number;
}

export interface Ga4CampaignRow {
  campaign: string;
  source: string;
  medium: string;
  sessions: number;
  totalUsers: number;
}

export interface Ga4CountryRow {
  country: string;
  totalUsers: number;
  sessions: number;
}

export interface Ga4LandingPageRow {
  landingPage: string;
  sessions: number;
  totalUsers: number;
  screenPageViews: number;
}

export type Ga4ReportResult =
  | {
      configured: true;
      available: true;
      dateRange: { startDate: string; endDate: string };
      overview: Ga4OverviewMetrics;
      sources: Ga4SourceMediumRow[];
      campaigns: Ga4CampaignRow[];
      countries: Ga4CountryRow[];
      landingPages: Ga4LandingPageRow[];
    }
  | {
      configured: boolean;
      available: false;
      reason: string;
    };

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ANALYTICS_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const TOKEN_TTL_MS = 45 * 60 * 1000;
const REPORT_CACHE_TTL_MS = 60 * 1000;

interface CachedToken {
  cacheKey: string;
  accessToken: string;
  expiresAt: number;
}

interface CachedReport {
  expiresAt: number;
  result: Ga4ReportResult;
}

let cachedToken: CachedToken | null = null;
const reportCache = new Map<string, CachedReport>();

export function resetGa4ReportingCachesForTests(): void {
  cachedToken = null;
  reportCache.clear();
}

function assertServerSide(): void {
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "test") {
    throw new Error("GA4 reporting service must only run on the server.");
  }
}

function readGa4Config(): {
  propertyId: string;
  clientEmail: string;
  privateKey: string;
} | null {
  assertServerSide();
  const propertyId = process.env.GA4_PROPERTY_ID?.trim() || "";
  const clientEmail = process.env.GA4_CLIENT_EMAIL?.trim() || "";
  const rawPrivateKey = process.env.GA4_PRIVATE_KEY?.trim() || "";

  if (!propertyId || !clientEmail || !rawPrivateKey) {
    return null;
  }
  if (!/^\d+$/.test(propertyId)) {
    return null;
  }

  return {
    propertyId,
    clientEmail,
    privateKey: rawPrivateKey.replace(/\\n/g, "\n"),
  };
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function createServiceAccountJwt(clientEmail: string, privateKey: string): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = toBase64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: ANALYTICS_SCOPE,
      aud: TOKEN_URL,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(privateKey, "base64url");
  return `${signingInput}.${signature}`;
}

async function getGoogleAccessToken(
  clientEmail: string,
  privateKey: string
): Promise<string | null> {
  const cacheKey = `${clientEmail}:${privateKey.length}`;
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    cachedToken.expiresAt > Date.now()
  ) {
    return cachedToken.accessToken;
  }

  const assertion = createServiceAccountJwt(clientEmail, privateKey);
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  });

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) {
    return null;
  }

  const ttlMs =
    typeof data.expires_in === "number" && data.expires_in > 120
      ? Math.min(data.expires_in * 1000 - 60_000, TOKEN_TTL_MS)
      : TOKEN_TTL_MS;

  cachedToken = {
    cacheKey,
    accessToken: data.access_token,
    expiresAt: Date.now() + ttlMs,
  };
  return data.access_token;
}

interface RawGa4Row {
  dimensionValues?: Array<{ value?: string }>;
  metricValues?: Array<{ value?: string }>;
}

interface RawGa4Response {
  rows?: RawGa4Row[];
}

async function runGa4Report(params: {
  propertyId: string;
  accessToken: string;
  startDate: string;
  endDate: string;
  dimensions: string[];
  metrics: string[];
  limit?: number;
}): Promise<RawGa4Row[]> {
  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${params.propertyId}:runReport`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${params.accessToken}`,
    },
    body: JSON.stringify({
      dateRanges: [{ startDate: params.startDate, endDate: params.endDate }],
      dimensions: params.dimensions.map((name) => ({ name })),
      metrics: params.metrics.map((name) => ({ name })),
      limit: params.limit ?? 50,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`GA4 Data API returned status ${response.status}`);
  }

  const payload = (await response.json()) as RawGa4Response;
  return Array.isArray(payload.rows) ? payload.rows : [];
}

function metricInt(row: RawGa4Row | undefined, index: number): number {
  const raw = row?.metricValues?.[index]?.value;
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dimStr(row: RawGa4Row, index: number, fallback = "(not set)"): string {
  const raw = row.dimensionValues?.[index]?.value?.trim();
  return raw && raw.length > 0 ? raw : fallback;
}

function normalizeLandingPath(rawPath: string): string {
  const withoutQuery = rawPath.split(/[?#]/)[0] || "/";
  return withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
}

/**
 * Fetches optional GA4 visitor, session, source, campaign, country, and
 * landing-page metrics from Google Analytics Data API v1 when configured.
 * Fails gracefully when credentials are absent or unreachable.
 */
export async function fetchGa4AnalyticsSummary(options?: {
  startDate?: string | null;
  endDate?: string | null;
}): Promise<Ga4ReportResult> {
  const config = readGa4Config();
  if (!config) {
    return {
      configured: false,
      available: false,
      reason:
        "GA4 Data API reporting is optional and currently unconfigured. Set GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, and GA4_PRIVATE_KEY on the server to display GA4 visitor and session benchmarks alongside first-party leads.",
    };
  }

  const startDate = options?.startDate || "30daysAgo";
  const endDate = options?.endDate || "today";
  const cacheKey = `${config.propertyId}:${startDate}:${endDate}`;

  const cached = reportCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  try {
    const accessToken = await getGoogleAccessToken(
      config.clientEmail,
      config.privateKey
    );
    if (!accessToken) {
      return {
        configured: true,
        available: false,
        reason:
          "Configured GA4 service account could not obtain an OAuth access token. Verify GA4_CLIENT_EMAIL and GA4_PRIVATE_KEY.",
      };
    }

    const [overviewRows, sourceRows, campaignRows, countryRows, landingRows] =
      await Promise.all([
        runGa4Report({
          propertyId: config.propertyId,
          accessToken,
          startDate,
          endDate,
          dimensions: [],
          metrics: [
            "totalUsers",
            "sessions",
            "screenPageViews",
            "engagedSessions",
          ],
          limit: 1,
        }),
        runGa4Report({
          propertyId: config.propertyId,
          accessToken,
          startDate,
          endDate,
          dimensions: ["sessionSource", "sessionMedium"],
          metrics: ["sessions", "totalUsers"],
          limit: 100,
        }),
        runGa4Report({
          propertyId: config.propertyId,
          accessToken,
          startDate,
          endDate,
          dimensions: ["sessionCampaignName", "sessionSource", "sessionMedium"],
          metrics: ["sessions", "totalUsers"],
          limit: 100,
        }),
        runGa4Report({
          propertyId: config.propertyId,
          accessToken,
          startDate,
          endDate,
          dimensions: ["country"],
          metrics: ["totalUsers", "sessions"],
          limit: 50,
        }),
        runGa4Report({
          propertyId: config.propertyId,
          accessToken,
          startDate,
          endDate,
          dimensions: ["landingPagePlusQueryString"],
          metrics: ["sessions", "totalUsers", "screenPageViews"],
          limit: 100,
        }),
      ]);

    const firstOverview = overviewRows[0];
    const overview: Ga4OverviewMetrics = {
      totalUsers: metricInt(firstOverview, 0),
      sessions: metricInt(firstOverview, 1),
      screenPageViews: metricInt(firstOverview, 2),
      engagedSessions: metricInt(firstOverview, 3),
    };

    const sources: Ga4SourceMediumRow[] = sourceRows.map((row) => ({
      source: dimStr(row, 0, "(direct)").toLowerCase(),
      medium: dimStr(row, 1, "(none)").toLowerCase(),
      sessions: metricInt(row, 0),
      totalUsers: metricInt(row, 1),
    }));

    const campaigns: Ga4CampaignRow[] = campaignRows
      .filter((row) => {
        const campaign = dimStr(row, 0, "(not set)");
        return campaign !== "(not set)" && campaign !== "(direct)";
      })
      .map((row) => ({
        campaign: dimStr(row, 0).toLowerCase(),
        source: dimStr(row, 1, "(direct)").toLowerCase(),
        medium: dimStr(row, 2, "(none)").toLowerCase(),
        sessions: metricInt(row, 0),
        totalUsers: metricInt(row, 1),
      }));

    const countries: Ga4CountryRow[] = countryRows.map((row) => ({
      country: dimStr(row, 0, "Unknown"),
      totalUsers: metricInt(row, 0),
      sessions: metricInt(row, 1),
    }));

    const landingMap = new Map<string, Ga4LandingPageRow>();
    for (const row of landingRows) {
      const path = normalizeLandingPath(dimStr(row, 0, "/"));
      const existing = landingMap.get(path) ?? {
        landingPage: path,
        sessions: 0,
        totalUsers: 0,
        screenPageViews: 0,
      };
      existing.sessions += metricInt(row, 0);
      existing.totalUsers += metricInt(row, 1);
      existing.screenPageViews += metricInt(row, 2);
      landingMap.set(path, existing);
    }

    const result: Ga4ReportResult = {
      configured: true,
      available: true,
      dateRange: { startDate, endDate },
      overview,
      sources,
      campaigns,
      countries,
      landingPages: Array.from(landingMap.values()).sort(
        (a, b) => b.sessions - a.sessions
      ),
    };

    reportCache.set(cacheKey, {
      expiresAt: Date.now() + REPORT_CACHE_TTL_MS,
      result,
    });

    return result;
  } catch {
    return {
      configured: true,
      available: false,
      reason:
        "Unable to fetch GA4 Data API metrics right now. Check GA4 property permissions for the service account; first-party lead attribution remains available.",
    };
  }
}
