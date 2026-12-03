import type { AttributionTouch, TrafficCategory } from "@/lib/analytics/attribution";
import { normalizeUtmValue } from "@/lib/analytics/utm";
import { getStrapiBaseUrl } from "@/lib/strapi/client";
import { COUNTRY_CODE_OPTIONS } from "@/lib/validation/phone";

export type AttributionViewMode = "first_touch" | "latest_touch";

export interface AnalyticsReportFilters {
  startDate?: string;
  endDate?: string;
  source?: string;
  medium?: string;
  campaign?: string;
  service?: string;
  status?: string;
  country?: string;
  verificationStatus?: string;
  attributionMode?: AttributionViewMode;
  page?: number;
  pageSize?: number;
}

export interface NormalizedLeadRecord {
  id: number | string;
  documentId: string | null;
  leadCode: string;
  formKind: string;
  status: string;
  verificationStatus: string;
  fullName: string;
  workEmail: string;
  company: string | null;
  countryCode: string | null;
  countryLabel: string;
  phone: string | null;
  serviceInterest: string | null;
  industryInterest: string | null;
  assessmentFocus: string | null;
  sourcePath: string | null;
  landingPage: string;
  initialReferrer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  trafficCategory: TrafficCategory;
  firstTouch: AttributionTouch;
  latestTouch: AttributionTouch;
  isAttributable: boolean;
  submittedAt: string;
}

export interface TrafficSourceReportRow {
  source: string;
  medium: string;
  trafficCategory: TrafficCategory | string;
  leads: number;
  verifiedLeads: number;
  sharePercent: number;
  ga4Sessions: number | null;
  ga4Users: number | null;
  leadConversionRate: number | null;
}

export interface CampaignReportRow {
  campaign: string;
  source: string;
  medium: string;
  leads: number;
  firstTouchLeads: number;
  latestTouchLeads: number;
  verifiedLeads: number;
  sharePercent: number;
  ga4Sessions: number | null;
  leadConversionRate: number | null;
}

export interface LandingPageReportRow {
  landingPage: string;
  leads: number;
  verifiedLeads: number;
  topSource: string;
  topCampaign: string;
  sharePercent: number;
  ga4Sessions: number | null;
  ga4Views: number | null;
  leadConversionRate: number | null;
}

export interface CountryReportRow {
  countryCode: string | null;
  countryLabel: string;
  leads: number;
  verifiedLeads: number;
  sharePercent: number;
  ga4Users: number | null;
  ga4Sessions: number | null;
}

export interface ServiceBreakdownRow {
  service: string;
  leads: number;
  verifiedLeads: number;
  sharePercent: number;
}

export interface LeadReportSummary {
  totalLeads: number;
  verifiedLeads: number;
  unverifiedLeads: number;
  qualifiedLeads: number;
  attributableLeads: number;
  attributableRate: number;
  distinctCountries: number;
  topSource: string | null;
  topCampaign: string | null;
  topLandingPage: string | null;
}

export interface LeadReportDataset {
  ok: true;
  filters: {
    startDate: string | null;
    endDate: string | null;
    source: string | null;
    medium: string | null;
    campaign: string | null;
    service: string | null;
    status: string | null;
    country: string | null;
    verificationStatus: string | null;
    attributionMode: AttributionViewMode;
    page: number;
    pageSize: number;
  };
  truncated: boolean;
  totalFetchedFromStrapi: number;
  summary: LeadReportSummary;
  filterOptions: {
    sources: string[];
    mediums: string[];
    campaigns: string[];
    services: string[];
    statuses: string[];
    countries: string[];
  };
  bySource: TrafficSourceReportRow[];
  byCampaign: CampaignReportRow[];
  byLandingPage: LandingPageReportRow[];
  byCountry: CountryReportRow[];
  byService: ServiceBreakdownRow[];
  leads: NormalizedLeadRecord[];
  allFilteredLeads: NormalizedLeadRecord[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface LeadReportError {
  ok: false;
  error: string;
}

export type LeadReportResult = LeadReportDataset | LeadReportError;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_STRAPI_PAGES = 10;
const STRAPI_PAGE_SIZE = 100;

const COUNTRY_LABEL_BY_CODE = new Map<string, string>(
  COUNTRY_CODE_OPTIONS.map((item) => [item.code, item.label])
);

const SEARCH_ENGINE_REGEX = /(^|\.)(google\.|bing\.com$|yahoo\.com$|duckduckgo\.com$|ecosia\.org$|baidu\.com$|yandex\.)/i;

function readStrapiApiToken(): string | null {
  const token = process.env.STRAPI_API_TOKEN?.trim();
  return token && token.length > 0 ? token : null;
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function extractDomain(rawReferrer: string | null): string | null {
  if (!rawReferrer) {
    return null;
  }
  try {
    return new URL(rawReferrer).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function normalizePath(rawPath: string | null | undefined): string {
  if (!rawPath) {
    return "/";
  }
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return "/";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.pathname || "/";
    } catch {
      return "/";
    }
  }
  const withoutQuery = trimmed.split(/[?#]/)[0] || "/";
  return withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
}

/**
 * Resolves a human-readable country label exclusively from an explicitly
 * submitted telephone country code; never infers geography from client IP.
 */
export function resolveCountryLabelFromCode(countryCode: string | null): string {
  if (!countryCode) {
    return "Not specified";
  }
  return COUNTRY_LABEL_BY_CODE.get(countryCode) || `Country code ${countryCode}`;
}

function coerceTouch(
  rawTouch: unknown,
  fallback: {
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    utmContent: string | null;
    utmTerm: string | null;
    landingPage: string;
    referrer: string | null;
    timestamp: string;
  }
): AttributionTouch {
  const record =
    rawTouch && typeof rawTouch === "object"
      ? (rawTouch as Record<string, unknown>)
      : null;

  const utmSource = normalizeUtmValue(
    asString(record?.utm_source) ?? fallback.utmSource
  );
  const utmMedium = normalizeUtmValue(
    asString(record?.utm_medium) ?? fallback.utmMedium
  );
  const utmCampaign = normalizeUtmValue(
    asString(record?.utm_campaign) ?? fallback.utmCampaign
  );
  const utmContent = normalizeUtmValue(
    asString(record?.utm_content) ?? fallback.utmContent
  );
  const utmTerm = normalizeUtmValue(
    asString(record?.utm_term) ?? fallback.utmTerm
  );

  const referrer = asString(record?.referrer) ?? fallback.referrer;
  const referrerDomain =
    asString(record?.referrer_domain) ?? extractDomain(referrer);
  const landingPage = normalizePath(
    asString(record?.landing_page) ?? fallback.landingPage
  );
  const landingPageUrl =
    asString(record?.landing_page_url) ?? landingPage;
  const timestamp = asString(record?.timestamp) ?? fallback.timestamp;

  const rawCategory = asString(record?.traffic_category);
  let trafficCategory: TrafficCategory;
  if (
    rawCategory === "utm_campaign" ||
    rawCategory === "organic_search" ||
    rawCategory === "referral" ||
    rawCategory === "direct" ||
    rawCategory === "unknown"
  ) {
    trafficCategory = rawCategory;
  } else if (utmSource || utmMedium || utmCampaign) {
    trafficCategory = "utm_campaign";
  } else if (referrerDomain && SEARCH_ENGINE_REGEX.test(referrerDomain)) {
    trafficCategory = "organic_search";
  } else if (referrerDomain) {
    trafficCategory = "referral";
  } else {
    trafficCategory = "direct";
  }

  return {
    utm_source: utmSource,
    utm_medium: utmMedium,
    utm_campaign: utmCampaign,
    utm_content: utmContent,
    utm_term: utmTerm,
    traffic_category: trafficCategory,
    landing_page: landingPage,
    landing_page_url: landingPageUrl,
    referrer,
    referrer_domain: referrerDomain,
    timestamp,
  };
}

function unwrapStrapiEntry(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object") {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  if (obj.attributes && typeof obj.attributes === "object") {
    return {
      id: obj.id,
      documentId: obj.documentId ?? null,
      ...(obj.attributes as Record<string, unknown>),
    };
  }
  return obj;
}

/**
 * Normalizes a raw Strapi lead entry into the reporting model used by the
 * dashboard tables, aggregations, and CSV export.
 */
export function normalizeStrapiLead(rawEntry: unknown): NormalizedLeadRecord {
  const row = unwrapStrapiEntry(rawEntry);
  const submittedAt =
    asString(row.submittedAt) ||
    asString(row.createdAt) ||
    new Date(0).toISOString();

  const landingPage = normalizePath(
    asString(row.landingPage) || asString(row.sourcePath) || "/"
  );
  const initialReferrer =
    asString(row.initialReferrer) || asString(row.referrer);
  const flatUtmSource = normalizeUtmValue(asString(row.utmSource));
  const flatUtmMedium = normalizeUtmValue(asString(row.utmMedium));
  const flatUtmCampaign = normalizeUtmValue(asString(row.utmCampaign));
  const flatUtmContent = normalizeUtmValue(asString(row.utmContent));
  const flatUtmTerm = normalizeUtmValue(asString(row.utmTerm));

  const firstTouch = coerceTouch(row.firstTouchAttribution, {
    utmSource: flatUtmSource,
    utmMedium: flatUtmMedium,
    utmCampaign: flatUtmCampaign,
    utmContent: flatUtmContent,
    utmTerm: flatUtmTerm,
    landingPage,
    referrer: initialReferrer,
    timestamp: submittedAt,
  });

  const latestTouch = coerceTouch(row.latestTouchAttribution, {
    utmSource: flatUtmSource ?? firstTouch.utm_source,
    utmMedium: flatUtmMedium ?? firstTouch.utm_medium,
    utmCampaign: flatUtmCampaign ?? firstTouch.utm_campaign,
    utmContent: flatUtmContent ?? firstTouch.utm_content,
    utmTerm: flatUtmTerm ?? firstTouch.utm_term,
    landingPage: asString(row.sourcePath) || firstTouch.landing_page,
    referrer: asString(row.referrer) ?? firstTouch.referrer,
    timestamp: submittedAt,
  });

  const countryCode = asString(row.countryCode);
  const effectiveSource =
    latestTouch.utm_source ||
    firstTouch.utm_source ||
    (latestTouch.traffic_category === "organic_search"
      ? latestTouch.referrer_domain || "organic_search"
      : latestTouch.referrer_domain || null);

  const isAttributable = Boolean(
    firstTouch.utm_source ||
      firstTouch.utm_campaign ||
      latestTouch.utm_source ||
      latestTouch.utm_campaign ||
      firstTouch.traffic_category === "organic_search" ||
      firstTouch.traffic_category === "referral" ||
      latestTouch.traffic_category === "organic_search" ||
      latestTouch.traffic_category === "referral"
  );

  return {
    id:
      typeof row.id === "number" || typeof row.id === "string"
        ? row.id
        : String(row.leadCode || "unknown"),
    documentId: asString(row.documentId),
    leadCode: asString(row.leadCode) || "UNTRACKED",
    formKind: asString(row.formKind) || "contact",
    status: asString(row.status) || "new",
    verificationStatus: asString(row.verificationStatus) || "unverified",
    fullName: asString(row.fullName) || "Unknown",
    workEmail: asString(row.workEmail) || "",
    company: asString(row.company),
    countryCode,
    countryLabel: resolveCountryLabelFromCode(countryCode),
    phone: asString(row.phone),
    serviceInterest: asString(row.serviceInterest),
    industryInterest: asString(row.industryInterest),
    assessmentFocus: asString(row.assessmentFocus),
    sourcePath: asString(row.sourcePath),
    landingPage: firstTouch.landing_page || landingPage,
    initialReferrer,
    utmSource: effectiveSource,
    utmMedium: latestTouch.utm_medium || firstTouch.utm_medium,
    utmCampaign: latestTouch.utm_campaign || firstTouch.utm_campaign,
    utmContent: latestTouch.utm_content || firstTouch.utm_content,
    utmTerm: latestTouch.utm_term || firstTouch.utm_term,
    trafficCategory: firstTouch.traffic_category,
    firstTouch,
    latestTouch,
    isAttributable,
    submittedAt,
  };
}

export function getEffectiveTouch(
  lead: NormalizedLeadRecord,
  mode: AttributionViewMode
): AttributionTouch {
  return mode === "latest_touch" ? lead.latestTouch : lead.firstTouch;
}

export function resolveTouchSourceLabel(touch: AttributionTouch): string {
  if (touch.utm_source) {
    return touch.utm_source;
  }
  if (touch.traffic_category === "organic_search") {
    return touch.referrer_domain || "organic_search";
  }
  if (touch.traffic_category === "referral") {
    return touch.referrer_domain || "referral";
  }
  if (touch.traffic_category === "direct") {
    return "direct";
  }
  return "unknown";
}

export function resolveTouchMediumLabel(touch: AttributionTouch): string {
  if (touch.utm_medium) {
    return touch.utm_medium;
  }
  if (touch.traffic_category === "organic_search") {
    return "organic";
  }
  if (touch.traffic_category === "referral") {
    return "referral";
  }
  if (touch.traffic_category === "direct") {
    return "(none)";
  }
  return "(not set)";
}

/**
 * Validates and normalizes incoming query filter parameters cleanly.
 */
export function parseAnalyticsFilters(
  raw: Record<string, string | null | undefined>
): {
  filters: LeadReportDataset["filters"];
  dateValidationError: string | null;
} {
  const startDate = asString(raw.startDate);
  const endDate = asString(raw.endDate);

  if (startDate && !ISO_DATE_REGEX.test(startDate)) {
    return {
      filters: buildDefaultFilters(),
      dateValidationError: "Invalid startDate format. Expected YYYY-MM-DD.",
    };
  }
  if (endDate && !ISO_DATE_REGEX.test(endDate)) {
    return {
      filters: buildDefaultFilters(),
      dateValidationError: "Invalid endDate format. Expected YYYY-MM-DD.",
    };
  }
  if (startDate && endDate && startDate > endDate) {
    return {
      filters: buildDefaultFilters(),
      dateValidationError: "startDate cannot be later than endDate.",
    };
  }

  const parsedPage = Number.parseInt(raw.page || "1", 10);
  const parsedPageSize = Number.parseInt(raw.pageSize || "25", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const pageSize =
    Number.isFinite(parsedPageSize) && parsedPageSize > 0
      ? Math.min(parsedPageSize, 100)
      : 25;

  const attributionMode: AttributionViewMode =
    raw.attributionMode === "latest_touch" ? "latest_touch" : "first_touch";

  return {
    filters: {
      startDate,
      endDate,
      source: asString(raw.source)?.toLowerCase() ?? null,
      medium: asString(raw.medium)?.toLowerCase() ?? null,
      campaign: asString(raw.campaign)?.toLowerCase() ?? null,
      service: asString(raw.service) ?? null,
      status: asString(raw.status)?.toLowerCase() ?? null,
      country: asString(raw.country) ?? null,
      verificationStatus: asString(raw.verificationStatus)?.toLowerCase() ?? null,
      attributionMode,
      page,
      pageSize,
    },
    dateValidationError: null,
  };
}

function buildDefaultFilters(): LeadReportDataset["filters"] {
  return {
    startDate: null,
    endDate: null,
    source: null,
    medium: null,
    campaign: null,
    service: null,
    status: null,
    country: null,
    verificationStatus: null,
    attributionMode: "first_touch",
    page: 1,
    pageSize: 25,
  };
}

function roundPercent(part: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((part / total) * 1000) / 10;
}

function pickTopKey(counts: Map<string, number>): string | null {
  let topKey: string | null = null;
  let maxCount = 0;
  for (const [key, count] of counts.entries()) {
    if (count > maxCount) {
      topKey = key;
      maxCount = count;
    }
  }
  return topKey;
}

function collectSortedOptions(values: Iterable<string | null | undefined>): string[] {
  const set = new Set<string>();
  for (const val of values) {
    if (val && val.trim()) {
      set.add(val.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Pure aggregation helper that computes summary KPIs, filter options, dimension
 * tables, and paginated lead rows from already-fetched leads.
 */
export function buildLeadReportDataset(
  allLeads: NormalizedLeadRecord[],
  filters: LeadReportDataset["filters"],
  options?: { truncated?: boolean; totalFetchedFromStrapi?: number }
): LeadReportDataset {
  const mode = filters.attributionMode;

  const dateBounded = allLeads.filter((lead) => {
    const day = lead.submittedAt.slice(0, 10);
    if (filters.startDate && day < filters.startDate) {
      return false;
    }
    if (filters.endDate && day > filters.endDate) {
      return false;
    }
    return true;
  });

  const filterOptions = {
    sources: collectSortedOptions(
      dateBounded.map((lead) => resolveTouchSourceLabel(getEffectiveTouch(lead, mode)))
    ),
    mediums: collectSortedOptions(
      dateBounded.map((lead) => resolveTouchMediumLabel(getEffectiveTouch(lead, mode)))
    ),
    campaigns: collectSortedOptions(
      dateBounded.map((lead) => getEffectiveTouch(lead, mode).utm_campaign)
    ),
    services: collectSortedOptions(dateBounded.map((lead) => lead.serviceInterest)),
    statuses: collectSortedOptions(dateBounded.map((lead) => lead.status)),
    countries: collectSortedOptions(dateBounded.map((lead) => lead.countryLabel)),
  };

  const filtered = dateBounded.filter((lead) => {
    const touch = getEffectiveTouch(lead, mode);
    const sourceLabel = resolveTouchSourceLabel(touch).toLowerCase();
    const mediumLabel = resolveTouchMediumLabel(touch).toLowerCase();
    const campaignLabel = (touch.utm_campaign || "").toLowerCase();

    if (filters.source && sourceLabel !== filters.source) {
      return false;
    }
    if (filters.medium && mediumLabel !== filters.medium) {
      return false;
    }
    if (filters.campaign && campaignLabel !== filters.campaign) {
      return false;
    }
    if (filters.service && (lead.serviceInterest || "Unspecified") !== filters.service) {
      return false;
    }
    if (filters.status && lead.status.toLowerCase() !== filters.status) {
      return false;
    }
    if (
      filters.verificationStatus &&
      lead.verificationStatus.toLowerCase() !== filters.verificationStatus
    ) {
      return false;
    }
    if (filters.country && lead.countryLabel !== filters.country) {
      return false;
    }
    return true;
  });

  const totalLeads = filtered.length;
  let verifiedLeads = 0;
  let unverifiedLeads = 0;
  let qualifiedLeads = 0;
  let attributableLeads = 0;

  const sourceMap = new Map<
    string,
    {
      source: string;
      medium: string;
      trafficCategory: string;
      leads: number;
      verifiedLeads: number;
    }
  >();
  const campaignMap = new Map<
    string,
    {
      campaign: string;
      source: string;
      medium: string;
      leads: number;
      firstTouchLeads: number;
      latestTouchLeads: number;
      verifiedLeads: number;
    }
  >();
  const landingMap = new Map<
    string,
    {
      landingPage: string;
      leads: number;
      verifiedLeads: number;
      sources: Map<string, number>;
      campaigns: Map<string, number>;
    }
  >();
  const countryMap = new Map<
    string,
    {
      countryCode: string | null;
      countryLabel: string;
      leads: number;
      verifiedLeads: number;
    }
  >();
  const serviceMap = new Map<
    string,
    { service: string; leads: number; verifiedLeads: number }
  >();

  const topSourceCounts = new Map<string, number>();
  const topCampaignCounts = new Map<string, number>();
  const topLandingCounts = new Map<string, number>();

  for (const lead of filtered) {
    const touch = getEffectiveTouch(lead, mode);
    const source = resolveTouchSourceLabel(touch);
    const medium = resolveTouchMediumLabel(touch);
    const campaign = touch.utm_campaign || "(none)";
    const landingPage = touch.landing_page || lead.landingPage || "/";
    const service = lead.serviceInterest || "General / Unspecified";
    const isVerified = lead.verificationStatus === "verified";

    if (isVerified) {
      verifiedLeads += 1;
    } else {
      unverifiedLeads += 1;
    }
    if (lead.status === "qualified") {
      qualifiedLeads += 1;
    }
    if (lead.isAttributable) {
      attributableLeads += 1;
    }

    topSourceCounts.set(source, (topSourceCounts.get(source) ?? 0) + 1);
    if (touch.utm_campaign) {
      topCampaignCounts.set(
        touch.utm_campaign,
        (topCampaignCounts.get(touch.utm_campaign) ?? 0) + 1
      );
    }
    topLandingCounts.set(landingPage, (topLandingCounts.get(landingPage) ?? 0) + 1);

    const sourceKey = `${source}::${medium}`;
    const sourceEntry = sourceMap.get(sourceKey) ?? {
      source,
      medium,
      trafficCategory: touch.traffic_category,
      leads: 0,
      verifiedLeads: 0,
    };
    sourceEntry.leads += 1;
    if (isVerified) sourceEntry.verifiedLeads += 1;
    sourceMap.set(sourceKey, sourceEntry);

    if (touch.utm_campaign || lead.firstTouch.utm_campaign || lead.latestTouch.utm_campaign) {
      const cName =
        touch.utm_campaign ||
        lead.firstTouch.utm_campaign ||
        lead.latestTouch.utm_campaign ||
        "(none)";
      const cKey = `${cName}::${source}::${medium}`;
      const cEntry = campaignMap.get(cKey) ?? {
        campaign: cName,
        source,
        medium,
        leads: 0,
        firstTouchLeads: 0,
        latestTouchLeads: 0,
        verifiedLeads: 0,
      };
      cEntry.leads += 1;
      if (lead.firstTouch.utm_campaign === cName) cEntry.firstTouchLeads += 1;
      if (lead.latestTouch.utm_campaign === cName) cEntry.latestTouchLeads += 1;
      if (isVerified) cEntry.verifiedLeads += 1;
      campaignMap.set(cKey, cEntry);
    }

    const lEntry = landingMap.get(landingPage) ?? {
      landingPage,
      leads: 0,
      verifiedLeads: 0,
      sources: new Map(),
      campaigns: new Map(),
    };
    lEntry.leads += 1;
    if (isVerified) lEntry.verifiedLeads += 1;
    lEntry.sources.set(source, (lEntry.sources.get(source) ?? 0) + 1);
    lEntry.campaigns.set(campaign, (lEntry.campaigns.get(campaign) ?? 0) + 1);
    landingMap.set(landingPage, lEntry);

    const countryEntry = countryMap.get(lead.countryLabel) ?? {
      countryCode: lead.countryCode,
      countryLabel: lead.countryLabel,
      leads: 0,
      verifiedLeads: 0,
    };
    countryEntry.leads += 1;
    if (isVerified) countryEntry.verifiedLeads += 1;
    countryMap.set(lead.countryLabel, countryEntry);

    const svcEntry = serviceMap.get(service) ?? {
      service,
      leads: 0,
      verifiedLeads: 0,
    };
    svcEntry.leads += 1;
    if (isVerified) svcEntry.verifiedLeads += 1;
    serviceMap.set(service, svcEntry);
  }

  const bySource: TrafficSourceReportRow[] = Array.from(sourceMap.values())
    .sort((a, b) => b.leads - a.leads || a.source.localeCompare(b.source))
    .map((item) => ({
      ...item,
      sharePercent: roundPercent(item.leads, totalLeads),
      ga4Sessions: null,
      ga4Users: null,
      leadConversionRate: null,
    }));

  const byCampaign: CampaignReportRow[] = Array.from(campaignMap.values())
    .sort((a, b) => b.leads - a.leads || a.campaign.localeCompare(b.campaign))
    .map((item) => ({
      ...item,
      sharePercent: roundPercent(item.leads, totalLeads),
      ga4Sessions: null,
      leadConversionRate: null,
    }));

  const byLandingPage: LandingPageReportRow[] = Array.from(landingMap.values())
    .sort((a, b) => b.leads - a.leads || a.landingPage.localeCompare(b.landingPage))
    .map((item) => ({
      landingPage: item.landingPage,
      leads: item.leads,
      verifiedLeads: item.verifiedLeads,
      topSource: pickTopKey(item.sources) || "direct",
      topCampaign: pickTopKey(item.campaigns) || "(none)",
      sharePercent: roundPercent(item.leads, totalLeads),
      ga4Sessions: null,
      ga4Views: null,
      leadConversionRate: null,
    }));

  const byCountry: CountryReportRow[] = Array.from(countryMap.values())
    .sort((a, b) => b.leads - a.leads || a.countryLabel.localeCompare(b.countryLabel))
    .map((item) => ({
      ...item,
      sharePercent: roundPercent(item.leads, totalLeads),
      ga4Users: null,
      ga4Sessions: null,
    }));

  const byService: ServiceBreakdownRow[] = Array.from(serviceMap.values())
    .sort((a, b) => b.leads - a.leads || a.service.localeCompare(b.service))
    .map((item) => ({
      ...item,
      sharePercent: roundPercent(item.leads, totalLeads),
    }));

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
  const safePage = Math.min(filters.page, totalPages);
  const startIdx = (safePage - 1) * filters.pageSize;
  const pagedLeads = filtered.slice(startIdx, startIdx + filters.pageSize);

  const distinctCountries = Array.from(countryMap.values()).filter(
    (row) => row.countryCode !== null
  ).length;

  return {
    ok: true,
    filters: {
      ...filters,
      page: safePage,
    },
    truncated: Boolean(options?.truncated),
    totalFetchedFromStrapi: options?.totalFetchedFromStrapi ?? allLeads.length,
    summary: {
      totalLeads,
      verifiedLeads,
      unverifiedLeads,
      qualifiedLeads,
      attributableLeads,
      attributableRate: roundPercent(attributableLeads, totalLeads),
      distinctCountries,
      topSource: pickTopKey(topSourceCounts),
      topCampaign: pickTopKey(topCampaignCounts),
      topLandingPage: pickTopKey(topLandingCounts),
    },
    filterOptions,
    bySource,
    byCampaign,
    byLandingPage,
    byCountry,
    byService,
    leads: pagedLeads,
    allFilteredLeads: filtered,
    pagination: {
      page: safePage,
      pageSize: filters.pageSize,
      totalItems,
      totalPages,
    },
  };
}

/**
 * Fetches persisted lead records from Strapi via server-side bearer token and
 * computes first-party marketing & lead attribution breakdowns.
 */
export async function fetchStrapiLeadReport(
  filters: LeadReportDataset["filters"]
): Promise<LeadReportResult> {
  const token = readStrapiApiToken();
  if (!token) {
    return {
      ok: false,
      error:
        "Server analytics configuration missing: STRAPI_API_TOKEN is required to read first-party lead attribution records.",
    };
  }

  const strapiBase = getStrapiBaseUrl();
  const collected: NormalizedLeadRecord[] = [];
  let page = 1;
  let pageCount = 1;
  let truncated = false;

  try {
    while (page <= pageCount && page <= MAX_STRAPI_PAGES) {
      const url = new URL(`${strapiBase}/api/leads`);
      url.searchParams.set("sort[0]", "submittedAt:desc");
      url.searchParams.set("sort[1]", "createdAt:desc");
      url.searchParams.set("pagination[page]", String(page));
      url.searchParams.set("pagination[pageSize]", String(STRAPI_PAGE_SIZE));

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        return {
          ok: false,
          error: `Unable to load lead records from CMS (status ${response.status}).`,
        };
      }

      const payload = (await response.json()) as {
        data?: unknown[];
        meta?: { pagination?: { pageCount?: number } };
      };
      const rows = Array.isArray(payload.data) ? payload.data : [];
      for (const row of rows) {
        collected.push(normalizeStrapiLead(row));
      }

      const reportedPageCount = payload.meta?.pagination?.pageCount;
      pageCount =
        typeof reportedPageCount === "number" && reportedPageCount > 0
          ? reportedPageCount
          : page;

      if (page >= MAX_STRAPI_PAGES && page < pageCount) {
        truncated = true;
      }

      page += 1;
    }
  } catch {
    return {
      ok: false,
      error: "Unable to reach Strapi CMS to fetch lead attribution records.",
    };
  }

  collected.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  return buildLeadReportDataset(collected, filters, {
    truncated,
    totalFetchedFromStrapi: collected.length,
  });
}

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes spreadsheet formula
 * injection (`=`, `+`, `-`, `@`, tab, CR) by prefixing a single quote.
 */
export function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  if (FORMULA_INJECTION_PREFIX.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Serializes filtered lead records into a UTF-8 spreadsheet-safe CSV export.
 */
export function exportLeadsToCsv(leads: NormalizedLeadRecord[]): string {
  const headers = [
    "Lead Code",
    "Submitted At",
    "Form Kind",
    "Status",
    "Verification Status",
    "Full Name",
    "Work Email",
    "Company",
    "Country Code",
    "Country",
    "Service Interest",
    "Industry Interest",
    "Landing Page",
    "Source Path",
    "Initial Referrer",
    "First Touch Category",
    "First Touch Source",
    "First Touch Medium",
    "First Touch Campaign",
    "First Touch Content",
    "First Touch Term",
    "Latest Touch Category",
    "Latest Touch Source",
    "Latest Touch Medium",
    "Latest Touch Campaign",
    "Latest Touch Content",
    "Latest Touch Term",
  ];

  const rows = leads.map((lead) =>
    [
      lead.leadCode,
      lead.submittedAt,
      lead.formKind,
      lead.status,
      lead.verificationStatus,
      lead.fullName,
      lead.workEmail,
      lead.company ?? "",
      lead.countryCode ?? "",
      lead.countryLabel,
      lead.serviceInterest ?? "",
      lead.industryInterest ?? "",
      lead.landingPage,
      lead.sourcePath ?? "",
      lead.initialReferrer ?? "",
      lead.firstTouch.traffic_category,
      lead.firstTouch.utm_source ?? resolveTouchSourceLabel(lead.firstTouch),
      lead.firstTouch.utm_medium ?? resolveTouchMediumLabel(lead.firstTouch),
      lead.firstTouch.utm_campaign ?? "",
      lead.firstTouch.utm_content ?? "",
      lead.firstTouch.utm_term ?? "",
      lead.latestTouch.traffic_category,
      lead.latestTouch.utm_source ?? resolveTouchSourceLabel(lead.latestTouch),
      lead.latestTouch.utm_medium ?? resolveTouchMediumLabel(lead.latestTouch),
      lead.latestTouch.utm_campaign ?? "",
      lead.latestTouch.utm_content ?? "",
      lead.latestTouch.utm_term ?? "",
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}
