import {
  fetchGa4AnalyticsSummary,
  type Ga4ReportResult,
} from "@/lib/analytics/ga4-reporting";
import {
  fetchStrapiLeadReport,
  type LeadReportDataset,
  parseAnalyticsFilters,
} from "@/lib/analytics/lead-reports";

export interface OverallConversionMetric {
  valuePercent: number | null;
  numeratorLabel: string;
  denominatorLabel: string;
  denominatorCount: number | null;
}

export interface CombinedAnalyticsPayload {
  ok: true;
  filters: LeadReportDataset["filters"];
  truncated: boolean;
  totalFetchedFromStrapi: number;
  summary: LeadReportDataset["summary"] & {
    leadToSessionConversionRate: OverallConversionMetric;
  };
  filterOptions: LeadReportDataset["filterOptions"];
  bySource: LeadReportDataset["bySource"];
  byCampaign: LeadReportDataset["byCampaign"];
  byLandingPage: LeadReportDataset["byLandingPage"];
  byCountry: LeadReportDataset["byCountry"];
  byService: LeadReportDataset["byService"];
  leads: LeadReportDataset["leads"];
  pagination: LeadReportDataset["pagination"];
  ga4: Ga4ReportResult;
}

export type CombinedAnalyticsResult =
  | CombinedAnalyticsPayload
  | { ok: false; status: number; error: string };

function roundRate(leads: number, sessions: number | null): number | null {
  if (!sessions || sessions <= 0) {
    return null;
  }
  return Math.round((leads / sessions) * 10000) / 100;
}

function normalizeGa4SourceKey(source: string, medium: string): string {
  const s = source === "(direct)" ? "direct" : source.toLowerCase();
  const m = medium.toLowerCase();
  return `${s}::${m}`;
}

function normalizeCountryKey(labelOrName: string): string {
  const stripped = labelOrName.replace(/\s*\(\+\d+\)\s*$/, "").trim().toLowerCase();
  if (stripped === "uae") return "united arab emirates";
  if (stripped === "us" || stripped === "usa") return "united states";
  if (stripped === "uk") return "united kingdom";
  return stripped;
}

/**
 * Loads first-party Strapi lead attribution and optional server-side GA4 Data
 * API visitor/session metrics, merging compatible dimensions cleanly.
 */
export async function getCombinedAnalyticsReport(
  rawQuery: Record<string, string | null | undefined>
): Promise<CombinedAnalyticsResult> {
  const { filters, dateValidationError } = parseAnalyticsFilters(rawQuery);
  if (dateValidationError) {
    return { ok: false, status: 400, error: dateValidationError };
  }

  const [leadReport, ga4Report] = await Promise.all([
    fetchStrapiLeadReport(filters),
    fetchGa4AnalyticsSummary({
      startDate: filters.startDate,
      endDate: filters.endDate,
    }),
  ]);

  if (!leadReport.ok) {
    return {
      ok: false,
      status: 502,
      error: leadReport.error,
    };
  }

  let bySource = leadReport.bySource;
  let byCampaign = leadReport.byCampaign;
  let byLandingPage = leadReport.byLandingPage;
  let byCountry = leadReport.byCountry;

  if (ga4Report.configured && ga4Report.available) {
    const gaSourceMap = new Map(
      ga4Report.sources.map((row) => [
        normalizeGa4SourceKey(row.source, row.medium),
        row,
      ])
    );
    bySource = leadReport.bySource.map((row) => {
      const match = gaSourceMap.get(normalizeGa4SourceKey(row.source, row.medium));
      const sessions = match ? match.sessions : null;
      return {
        ...row,
        ga4Sessions: sessions,
        ga4Users: match ? match.totalUsers : null,
        leadConversionRate: roundRate(row.leads, sessions),
      };
    });

    const gaCampaignMap = new Map<string, number>();
    for (const row of ga4Report.campaigns) {
      gaCampaignMap.set(
        row.campaign,
        (gaCampaignMap.get(row.campaign) ?? 0) + row.sessions
      );
    }
    byCampaign = leadReport.byCampaign.map((row) => {
      const sessions = gaCampaignMap.get(row.campaign.toLowerCase()) ?? null;
      return {
        ...row,
        ga4Sessions: sessions,
        leadConversionRate: roundRate(row.leads, sessions),
      };
    });

    const gaLandingMap = new Map(
      ga4Report.landingPages.map((row) => [row.landingPage, row])
    );
    byLandingPage = leadReport.byLandingPage.map((row) => {
      const match = gaLandingMap.get(row.landingPage);
      const sessions = match ? match.sessions : null;
      return {
        ...row,
        ga4Sessions: sessions,
        ga4Views: match ? match.screenPageViews : null,
        leadConversionRate: roundRate(row.leads, sessions),
      };
    });

    const gaCountryMap = new Map(
      ga4Report.countries.map((row) => [normalizeCountryKey(row.country), row])
    );
    byCountry = leadReport.byCountry.map((row) => {
      const key = normalizeCountryKey(row.countryLabel);
      const match =
        gaCountryMap.get(key) ||
        (key === "us / canada" ? gaCountryMap.get("united states") : undefined);
      return {
        ...row,
        ga4Users: match ? match.totalUsers : null,
        ga4Sessions: match ? match.sessions : null,
      };
    });
  }

  const ga4SessionsTotal =
    ga4Report.configured && ga4Report.available ? ga4Report.overview.sessions : null;

  const leadToSessionConversionRate: OverallConversionMetric = {
    valuePercent:
      ga4SessionsTotal && ga4SessionsTotal > 0
        ? roundRate(leadReport.summary.totalLeads, ga4SessionsTotal)
        : null,
    numeratorLabel: "First-Party Leads",
    denominatorLabel:
      ga4SessionsTotal !== null
        ? "GA4 Sessions"
        : "GA4 Sessions unavailable (configure GA4 Data API)",
    denominatorCount: ga4SessionsTotal,
  };

  return {
    ok: true,
    filters: leadReport.filters,
    truncated: leadReport.truncated,
    totalFetchedFromStrapi: leadReport.totalFetchedFromStrapi,
    summary: {
      ...leadReport.summary,
      leadToSessionConversionRate,
    },
    filterOptions: leadReport.filterOptions,
    bySource,
    byCampaign,
    byLandingPage,
    byCountry,
    byService: leadReport.byService,
    leads: leadReport.leads,
    pagination: leadReport.pagination,
    ga4: ga4Report,
  };
}
