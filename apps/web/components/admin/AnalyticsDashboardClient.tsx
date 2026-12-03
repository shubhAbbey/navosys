"use client";

import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Heading,
  Section,
  Text,
} from "@/components/ui";
import { FormField, Input, Select } from "@/components/ui/FormField";
import type { CombinedAnalyticsPayload } from "@/lib/analytics/combined-report";
import {
  type AttributionViewMode,
  resolveTouchMediumLabel,
  resolveTouchSourceLabel,
} from "@/lib/analytics/lead-reports";

export interface AnalyticsDashboardClientProps {
  initialData: CombinedAnalyticsPayload | null;
  initialError?: string | null;
}

interface FilterState {
  startDate: string;
  endDate: string;
  source: string;
  medium: string;
  campaign: string;
  service: string;
  status: string;
  country: string;
  verificationStatus: string;
  attributionMode: AttributionViewMode;
}

function buildFilterState(data: CombinedAnalyticsPayload | null): FilterState {
  return {
    startDate: data?.filters.startDate || "",
    endDate: data?.filters.endDate || "",
    source: data?.filters.source || "",
    medium: data?.filters.medium || "",
    campaign: data?.filters.campaign || "",
    service: data?.filters.service || "",
    status: data?.filters.status || "",
    country: data?.filters.country || "",
    verificationStatus: data?.filters.verificationStatus || "",
    attributionMode: data?.filters.attributionMode || "first_touch",
  };
}

function buildSearchParams(
  filters: FilterState,
  page: number,
  pageSize = 25
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.source) params.set("source", filters.source);
  if (filters.medium) params.set("medium", filters.medium);
  if (filters.campaign) params.set("campaign", filters.campaign);
  if (filters.service) params.set("service", filters.service);
  if (filters.status) params.set("status", filters.status);
  if (filters.country) params.set("country", filters.country);
  if (filters.verificationStatus) {
    params.set("verificationStatus", filters.verificationStatus);
  }
  params.set("attributionMode", filters.attributionMode);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  return params;
}

function formatDateDisplay(iso: string): string {
  if (!iso || iso.startsWith("1970-")) {
    return "Unknown";
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso.slice(0, 10);
  }
  return parsed.toISOString().slice(0, 16).replace("T", " ");
}

function MetricShareBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-teal"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="text-xs font-medium text-steel">{percent}%</span>
    </div>
  );
}

export function AnalyticsDashboardClient({
  initialData,
  initialError = null,
}: AnalyticsDashboardClientProps) {
  const [data, setData] = useState<CombinedAnalyticsPayload | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [filters, setFilters] = useState<FilterState>(() =>
    buildFilterState(initialData)
  );
  const [loading, setLoading] = useState(false);

  async function loadReport(nextFilters: FilterState, nextPage = 1) {
    setLoading(true);
    setError(null);
    try {
      const qs = buildSearchParams(nextFilters, nextPage).toString();
      const response = await fetch(`/api/admin/analytics/report?${qs}`, {
        cache: "no-store",
      });
      const json = (await response.json()) as
        | CombinedAnalyticsPayload
        | { ok?: boolean; error?: string };

      if (!response.ok || !json || json.ok !== true || !("summary" in json)) {
        setError(
          (json && "error" in json && json.error) ||
            "Unable to refresh analytics report."
        );
        return;
      }

      setData(json);
    } catch {
      setError("Network error while fetching analytics report.");
    } finally {
      setLoading(false);
    }
  }

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    void loadReport(filters, 1);
  }

  function handleResetFilters() {
    const empty: FilterState = {
      startDate: "",
      endDate: "",
      source: "",
      medium: "",
      campaign: "",
      service: "",
      status: "",
      country: "",
      verificationStatus: "",
      attributionMode: "first_touch",
    };
    setFilters(empty);
    void loadReport(empty, 1);
  }

  function handleAttributionModeChange(mode: AttributionViewMode) {
    const updated = { ...filters, attributionMode: mode };
    setFilters(updated);
    void loadReport(updated, 1);
  }

  const exportUrl = `/api/admin/analytics/export?${buildSearchParams(
    filters,
    1,
    100
  ).toString()}`;

  const ga4Connected = Boolean(data?.ga4.configured && data.ga4.available);
  const ga4Overview =
    data?.ga4.configured && data.ga4.available ? data.ga4.overview : null;
  const ga4UnavailableReason =
    data && !data.ga4.available ? data.ga4.reason : null;

  return (
    <Section spacing="default" surface="ivory">
      <Container size="wide">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Badge variant="teal">Internal Marketing &amp; Lead Attribution</Badge>
            <Heading as="h1" scale="h2" className="mt-3">
              NAVOSYS Analytics Dashboard
            </Heading>
            <Text className="mt-2 max-w-3xl text-steel">
              First-party lead attribution from Strapi &amp; Neon PostgreSQL combined
              with optional Google Analytics 4 Data API visitor metrics.
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Attribution model view"
              className="inline-flex rounded-lg border border-border bg-surface p-1"
            >
              <button
                type="button"
                onClick={() => handleAttributionModeChange("first_touch")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filters.attributionMode === "first_touch"
                    ? "bg-navy text-white"
                    : "text-navy hover:bg-canvas"
                }`}
              >
                First-Touch
              </button>
              <button
                type="button"
                onClick={() => handleAttributionModeChange("latest_touch")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filters.attributionMode === "latest_touch"
                    ? "bg-navy text-white"
                    : "text-navy hover:bg-canvas"
                }`}
              >
                Latest-Touch
              </button>
            </div>

            <a
              href={exportUrl}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-navy bg-surface px-4 text-sm font-semibold text-navy transition-colors hover:bg-navy hover:text-white"
            >
              Export CSV
            </a>
          </div>
        </div>

        {error && (
          <Alert variant="error" title="Report unavailable" className="mt-6">
            {error}
          </Alert>
        )}

        {ga4UnavailableReason && (
          <Alert
            variant="info"
            title="GA4 Data API visitor metrics unavailable"
            className="mt-6"
          >
            {ga4UnavailableReason}
          </Alert>
        )}

        {data?.truncated && (
          <Alert
            variant="warning"
            title="Showing most recent 1,000 leads"
            className="mt-4"
          >
            Narrow your date range filters to inspect older historical cohorts cleanly.
          </Alert>
        )}

        <Card surface="white" className="mt-6">
          <form onSubmit={handleApplyFilters} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label="Start Date" id="filter-start-date">
                <Input
                  id="filter-start-date"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                />
              </FormField>

              <FormField label="End Date" id="filter-end-date">
                <Input
                  id="filter-end-date"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                />
              </FormField>

              <FormField label="Source" id="filter-source">
                <Select
                  id="filter-source"
                  value={filters.source}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, source: e.target.value }))
                  }
                >
                  <option value="">All sources</option>
                  {data?.filterOptions.sources.map((src) => (
                    <option key={src} value={src.toLowerCase()}>
                      {src}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Medium" id="filter-medium">
                <Select
                  id="filter-medium"
                  value={filters.medium}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, medium: e.target.value }))
                  }
                >
                  <option value="">All mediums</option>
                  {data?.filterOptions.mediums.map((med) => (
                    <option key={med} value={med.toLowerCase()}>
                      {med}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Campaign" id="filter-campaign">
                <Select
                  id="filter-campaign"
                  value={filters.campaign}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, campaign: e.target.value }))
                  }
                >
                  <option value="">All campaigns</option>
                  {data?.filterOptions.campaigns.map((camp) => (
                    <option key={camp} value={camp.toLowerCase()}>
                      {camp}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Service Interest" id="filter-service">
                <Select
                  id="filter-service"
                  value={filters.service}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, service: e.target.value }))
                  }
                >
                  <option value="">All services</option>
                  {data?.filterOptions.services.map((svc) => (
                    <option key={svc} value={svc}>
                      {svc}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Lead Status" id="filter-status">
                <Select
                  id="filter-status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value="">All statuses</option>
                  {(data?.filterOptions.statuses.length
                    ? data.filterOptions.statuses
                    : ["new", "reviewed", "qualified", "archived"]
                  ).map((st) => (
                    <option key={st} value={st.toLowerCase()}>
                      {st}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Country (Phone Prefix)" id="filter-country">
                <Select
                  id="filter-country"
                  value={filters.country}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, country: e.target.value }))
                  }
                >
                  <option value="">All countries</option>
                  {data?.filterOptions.countries.map((ct) => (
                    <option key={ct} value={ct}>
                      {ct}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="w-full sm:w-56">
                <FormField label="Verification" id="filter-verification">
                  <Select
                    id="filter-verification"
                    value={filters.verificationStatus}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        verificationStatus: e.target.value,
                      }))
                    }
                  >
                    <option value="">All verification states</option>
                    <option value="verified">Verified only</option>
                    <option value="unverified">Unverified only</option>
                  </Select>
                </FormField>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="secondary" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Refreshing..." : "Apply Filters"}
                </Button>
              </div>
            </div>
          </form>
        </Card>

        {data && (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card surface="white">
                <Text variant="muted">Total Leads</Text>
                <p className="mt-1 text-2xl font-bold text-navy">
                  {data.summary.totalLeads}
                </p>
                <Text variant="muted" className="mt-2">
                  {data.summary.verifiedLeads} verified ·{" "}
                  {data.summary.qualifiedLeads} qualified
                </Text>
              </Card>

              <Card surface="white">
                <Text variant="muted">Attributable Leads</Text>
                <p className="mt-1 text-2xl font-bold text-navy">
                  {data.summary.attributableLeads}
                </p>
                <Text variant="muted" className="mt-2">
                  {data.summary.attributableRate}% non-direct / tagged
                </Text>
              </Card>

              <Card surface="white">
                <Text variant="muted">
                  Top Source ({filters.attributionMode === "first_touch" ? "First" : "Latest"})
                </Text>
                <p className="mt-2 truncate text-lg font-semibold text-navy">
                  {data.summary.topSource || "No data yet"}
                </p>
                <Text variant="muted" className="mt-2">
                  Countries: {data.summary.distinctCountries}
                </Text>
              </Card>

              <Card surface="white">
                <Text variant="muted">Top Campaign</Text>
                <p className="mt-2 truncate text-lg font-semibold text-navy">
                  {data.summary.topCampaign || "No tagged campaigns"}
                </p>
                <Text variant="muted" className="mt-2 truncate">
                  Landing: {data.summary.topLandingPage || "/"}
                </Text>
              </Card>

              <Card surface="white">
                <Text variant="muted">Lead Conversion Rate</Text>
                <p className="mt-1 text-2xl font-bold text-navy">
                  {data.summary.leadToSessionConversionRate.valuePercent !== null
                    ? `${data.summary.leadToSessionConversionRate.valuePercent}%`
                    : "N/A"}
                </p>
                <Text variant="muted" className="mt-2">
                  {data.summary.leadToSessionConversionRate.denominatorCount !== null
                    ? `${data.summary.totalLeads} leads / ${data.summary.leadToSessionConversionRate.denominatorCount} GA4 sessions`
                    : data.summary.leadToSessionConversionRate.denominatorLabel}
                </Text>
              </Card>
            </div>

            {ga4Overview && (
              <Card surface="white" className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Heading as="h2" scale="h4">
                    GA4 Traffic Overview
                  </Heading>
                  <Badge variant="teal">
                    {data.ga4.configured && data.ga4.available
                      ? `${data.ga4.dateRange.startDate} to ${data.ga4.dateRange.endDate}`
                      : "Connected"}
                  </Badge>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-4">
                  <div>
                    <Text variant="muted">GA4 Total Users</Text>
                    <p className="mt-1 text-xl font-semibold text-navy">
                      {ga4Overview.totalUsers.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <Text variant="muted">GA4 Sessions</Text>
                    <p className="mt-1 text-xl font-semibold text-navy">
                      {ga4Overview.sessions.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <Text variant="muted">Page Views</Text>
                    <p className="mt-1 text-xl font-semibold text-navy">
                      {ga4Overview.screenPageViews.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <Text variant="muted">Engaged Sessions</Text>
                    <p className="mt-1 text-xl font-semibold text-navy">
                      {ga4Overview.engagedSessions.toLocaleString()}
                    </p>
                  </div>
                </div>
              </Card>
            )}

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <Card surface="white">
                <Heading as="h2" scale="h4">
                  Traffic Source &amp; Medium Performance
                </Heading>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-steel">
                      <tr>
                        <th className="py-2 pr-3">Source / Medium</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3 text-right">Leads</th>
                        <th className="py-2 pr-3">Share</th>
                        {ga4Connected && (
                          <th className="py-2 text-right">GA4 Sessions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.bySource.length === 0 ? (
                        <tr>
                          <td
                            colSpan={ga4Connected ? 5 : 4}
                            className="py-6 text-center text-steel"
                          >
                            No leads match the selected filters.
                          </td>
                        </tr>
                      ) : (
                        data.bySource.map((row) => (
                          <tr key={`${row.source}-${row.medium}`}>
                            <td className="py-2.5 pr-3 font-medium text-navy">
                              {row.source} / {row.medium}
                            </td>
                            <td className="py-2.5 pr-3 text-steel">
                              {row.trafficCategory}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-navy">
                              {row.leads}
                            </td>
                            <td className="py-2.5 pr-3">
                              <MetricShareBar percent={row.sharePercent} />
                            </td>
                            {ga4Connected && (
                              <td className="py-2.5 text-right text-steel">
                                {row.ga4Sessions !== null ? row.ga4Sessions : "—"}
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card surface="white">
                <Heading as="h2" scale="h4">
                  Campaign Performance Report
                </Heading>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-steel">
                      <tr>
                        <th className="py-2 pr-3">Campaign</th>
                        <th className="py-2 pr-3">Source / Medium</th>
                        <th className="py-2 pr-3 text-right">First</th>
                        <th className="py-2 pr-3 text-right">Latest</th>
                        <th className="py-2 text-right">Verified</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.byCampaign.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-steel">
                            No UTM-tagged campaigns recorded for this filter range.
                          </td>
                        </tr>
                      ) : (
                        data.byCampaign.map((row) => (
                          <tr
                            key={`${row.campaign}-${row.source}-${row.medium}`}
                          >
                            <td className="py-2.5 pr-3 font-medium text-navy">
                              {row.campaign}
                            </td>
                            <td className="py-2.5 pr-3 text-steel">
                              {row.source} / {row.medium}
                            </td>
                            <td className="py-2.5 pr-3 text-right text-navy">
                              {row.firstTouchLeads}
                            </td>
                            <td className="py-2.5 pr-3 text-right text-navy">
                              {row.latestTouchLeads}
                            </td>
                            <td className="py-2.5 text-right text-steel">
                              {row.verifiedLeads}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card surface="white">
                <Heading as="h2" scale="h4">
                  Landing Page Performance
                </Heading>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-steel">
                      <tr>
                        <th className="py-2 pr-3">Landing Page</th>
                        <th className="py-2 pr-3">Top Source</th>
                        <th className="py-2 pr-3 text-right">Leads</th>
                        <th className="py-2">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.byLandingPage.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-steel">
                            No landing page records for this filter range.
                          </td>
                        </tr>
                      ) : (
                        data.byLandingPage.map((row) => (
                          <tr key={row.landingPage}>
                            <td className="py-2.5 pr-3 font-mono text-xs text-navy">
                              {row.landingPage}
                            </td>
                            <td className="py-2.5 pr-3 text-steel">
                              {row.topSource}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-navy">
                              {row.leads}
                            </td>
                            <td className="py-2.5">
                              <MetricShareBar percent={row.sharePercent} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Card surface="white">
                <Heading as="h2" scale="h4">
                  Country &amp; Service Breakdown
                </Heading>
                <Text variant="muted" className="mt-1">
                  Country comes strictly from submitted phone prefix (+ optional GA4 geo).
                </Text>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-steel">
                      <tr>
                        <th className="py-2 pr-3">Country</th>
                        <th className="py-2 pr-3 text-right">Leads</th>
                        <th className="py-2 pr-3 text-right">Verified</th>
                        {ga4Connected && (
                          <th className="py-2 text-right">GA4 Users</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.byCountry.length === 0 ? (
                        <tr>
                          <td
                            colSpan={ga4Connected ? 4 : 3}
                            className="py-6 text-center text-steel"
                          >
                            No country records available.
                          </td>
                        </tr>
                      ) : (
                        data.byCountry.map((row) => (
                          <tr key={row.countryLabel}>
                            <td className="py-2.5 pr-3 font-medium text-navy">
                              {row.countryLabel}
                            </td>
                            <td className="py-2.5 pr-3 text-right font-semibold text-navy">
                              {row.leads}
                            </td>
                            <td className="py-2.5 pr-3 text-right text-steel">
                              {row.verifiedLeads}
                            </td>
                            {ga4Connected && (
                              <td className="py-2.5 text-right text-steel">
                                {row.ga4Users !== null ? row.ga4Users : "—"}
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            <Card surface="white" className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Heading as="h2" scale="h4">
                    Lead Attribution Report
                  </Heading>
                  <Text variant="muted" className="mt-1">
                    Showing page {data.pagination.page} of{" "}
                    {data.pagination.totalPages} ({data.pagination.totalItems}{" "}
                    matching leads)
                  </Text>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-steel">
                    <tr>
                      <th className="py-2 pr-3">Submitted</th>
                      <th className="py-2 pr-3">Lead &amp; Contact</th>
                      <th className="py-2 pr-3">Service / Form</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Landing Page</th>
                      <th className="py-2 pr-3">First Touch</th>
                      <th className="py-2">Latest Touch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.leads.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-steel">
                          No leads recorded matching these filters yet.
                        </td>
                      </tr>
                    ) : (
                      data.leads.map((lead) => (
                        <tr key={`${lead.leadCode}-${lead.id}`}>
                          <td className="whitespace-nowrap py-3 pr-3 text-xs text-steel">
                            {formatDateDisplay(lead.submittedAt)}
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-medium text-navy">
                              {lead.fullName}
                            </p>
                            <p className="text-xs text-steel">
                              {lead.workEmail}
                              {lead.company ? ` · ${lead.company}` : ""}
                            </p>
                            <p className="font-mono text-[11px] text-steel">
                              {lead.leadCode}
                            </p>
                          </td>
                          <td className="py-3 pr-3 text-xs text-navy">
                            <p className="font-medium">
                              {lead.serviceInterest || "General Inquiry"}
                            </p>
                            <p className="text-steel">{lead.formKind}</p>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex flex-col gap-1">
                              <Badge
                                variant={
                                  lead.verificationStatus === "verified"
                                    ? "teal"
                                    : "neutral"
                                }
                              >
                                {lead.verificationStatus}
                              </Badge>
                              <span className="text-xs text-steel">
                                {lead.status}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3 font-mono text-xs text-navy">
                            {lead.landingPage}
                          </td>
                          <td className="py-3 pr-3 text-xs text-navy">
                            <p className="font-medium">
                              {resolveTouchSourceLabel(lead.firstTouch)} /{" "}
                              {resolveTouchMediumLabel(lead.firstTouch)}
                            </p>
                            <p className="text-steel">
                              {lead.firstTouch.utm_campaign || "no campaign"}
                            </p>
                          </td>
                          <td className="py-3 text-xs text-navy">
                            <p className="font-medium">
                              {resolveTouchSourceLabel(lead.latestTouch)} /{" "}
                              {resolveTouchMediumLabel(lead.latestTouch)}
                            </p>
                            <p className="text-steel">
                              {lead.latestTouch.utm_campaign || "no campaign"}
                            </p>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {data.pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={loading || data.pagination.page <= 1}
                    onClick={() =>
                      void loadReport(filters, data.pagination.page - 1)
                    }
                  >
                    Previous Page
                  </Button>
                  <Text variant="muted">
                    Page {data.pagination.page} of {data.pagination.totalPages}
                  </Text>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={
                      loading ||
                      data.pagination.page >= data.pagination.totalPages
                    }
                    onClick={() =>
                      void loadReport(filters, data.pagination.page + 1)
                    }
                  >
                    Next Page
                  </Button>
                </div>
              )}
            </Card>
          </>
        )}
      </Container>
    </Section>
  );
}
