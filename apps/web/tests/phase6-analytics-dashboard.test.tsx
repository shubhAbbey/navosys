import { generateKeyPairSync } from "node:crypto";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as exportCsvGet } from "@/app/api/admin/analytics/export/route";
import { GET as reportApiGet } from "@/app/api/admin/analytics/report/route";
import { AnalyticsDashboardClient } from "@/components/admin/AnalyticsDashboardClient";
import {
  fetchGa4AnalyticsSummary,
  resetGa4ReportingCachesForTests,
} from "@/lib/analytics/ga4-reporting";
import {
  buildLeadReportDataset,
  escapeCsvCell,
  exportLeadsToCsv,
  normalizeStrapiLead,
  parseAnalyticsFilters,
} from "@/lib/analytics/lead-reports";
import * as strapiAdminAuth from "@/lib/auth/strapi-admin";

const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_FETCH = global.fetch;

const SAMPLE_STRAPI_LEADS = [
  {
    id: 101,
    documentId: "lead-doc-101",
    leadCode: "NV-20261201-AAA111",
    formKind: "consultation",
    status: "qualified",
    verificationStatus: "verified",
    fullName: "Alice Johnson",
    workEmail: "alice@example.com",
    company: "Acme Corp",
    countryCode: "+44",
    phone: "+447700900123",
    serviceInterest: "AI Integration",
    industryInterest: "FinTech",
    sourcePath: "/contact/book-consultation",
    landingPage: "/services/ai-integration",
    initialReferrer: "https://www.linkedin.com/",
    utmSource: "linkedin",
    utmMedium: "organic_social",
    utmCampaign: "ai_integration_launch",
    utmContent: "carousel_a",
    utmTerm: null,
    submittedAt: "2026-12-01T10:15:00.000Z",
    firstTouchAttribution: {
      utm_source: "linkedin",
      utm_medium: "organic_social",
      utm_campaign: "ai_integration_launch",
      utm_content: "carousel_a",
      utm_term: null,
      traffic_category: "utm_campaign",
      landing_page: "/services/ai-integration",
      landing_page_url:
        "https://navosys.in/services/ai-integration?utm_source=linkedin",
      referrer: "https://www.linkedin.com/",
      referrer_domain: "linkedin.com",
      timestamp: "2026-12-01T10:00:00.000Z",
    },
    latestTouchAttribution: {
      utm_source: "linkedin",
      utm_medium: "organic_social",
      utm_campaign: "ai_integration_launch",
      utm_content: "carousel_a",
      utm_term: null,
      traffic_category: "utm_campaign",
      landing_page: "/contact/book-consultation",
      landing_page_url: "https://navosys.in/contact/book-consultation",
      referrer: "https://www.linkedin.com/",
      referrer_domain: "linkedin.com",
      timestamp: "2026-12-01T10:14:00.000Z",
    },
  },
  {
    id: 102,
    documentId: "lead-doc-102",
    leadCode: "NV-20261202-BBB222",
    formKind: "quote",
    status: "new",
    verificationStatus: "unverified",
    fullName: "=CMD|'/C calc'!A0",
    workEmail: "bob@globex.example",
    company: "+Globex Corp",
    countryCode: "+1",
    phone: "+14155550199",
    serviceInterest: "Cloud Migration",
    sourcePath: "/contact/get-quote",
    landingPage: "/services/cloud-migration",
    initialReferrer: "https://www.google.com/",
    submittedAt: "2026-12-02T14:30:00.000Z",
    firstTouchAttribution: {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
      utm_term: null,
      traffic_category: "organic_search",
      landing_page: "/services/cloud-migration",
      landing_page_url: "https://navosys.in/services/cloud-migration",
      referrer: "https://www.google.com/",
      referrer_domain: "google.com",
      timestamp: "2026-12-02T14:10:00.000Z",
    },
    latestTouchAttribution: {
      utm_source: "newsletter",
      utm_medium: "email",
      utm_campaign: "cloud_migration_campaign",
      utm_content: "hero_cta",
      utm_term: null,
      traffic_category: "utm_campaign",
      landing_page: "/contact/get-quote",
      landing_page_url: "https://navosys.in/contact/get-quote",
      referrer: null,
      referrer_domain: null,
      timestamp: "2026-12-02T14:29:00.000Z",
    },
  },
  {
    id: 103,
    documentId: "lead-doc-103",
    leadCode: "NV-20261203-CCC333",
    formKind: "contact",
    status: "reviewed",
    verificationStatus: "verified",
    fullName: "Priya Sharma",
    workEmail: "priya@in.example",
    company: "Navo Partner",
    countryCode: "+91",
    phone: "+919820098200",
    serviceInterest: "AI Integration",
    sourcePath: "/contact",
    landingPage: "/",
    submittedAt: "2026-12-03T08:00:00.000Z",
    firstTouchAttribution: {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
      utm_term: null,
      traffic_category: "direct",
      landing_page: "/",
      landing_page_url: "https://navosys.in/",
      referrer: null,
      referrer_domain: null,
      timestamp: "2026-12-03T07:55:00.000Z",
    },
    latestTouchAttribution: {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
      utm_term: null,
      traffic_category: "direct",
      landing_page: "/contact",
      landing_page_url: "https://navosys.in/contact",
      referrer: null,
      referrer_domain: null,
      timestamp: "2026-12-03T07:59:00.000Z",
    },
  },
];

describe("Phase 6 & 7 — Analytics Reporting Engine, Admin APIs & Dashboard", () => {
  beforeEach(() => {
    resetGa4ReportingCachesForTests();
    process.env = { ...ORIGINAL_ENV };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    global.fetch = ORIGINAL_FETCH;
    vi.restoreAllMocks();
  });

  it("rejects unauthenticated requests to /api/admin/analytics/report and /export with 401", async () => {
    vi.spyOn(strapiAdminAuth, "getAuthenticatedAdminUser").mockResolvedValue(
      null
    );

    const reportRes = await reportApiGet(
      new Request("https://navosys.in/api/admin/analytics/report")
    );
    expect(reportRes.status).toBe(401);

    const exportRes = await exportCsvGet(
      new Request("https://navosys.in/api/admin/analytics/export")
    );
    expect(exportRes.status).toBe(401);
  });

  it("aggregates first-touch vs latest-touch attribution, filters, pagination, and countries accurately", () => {
    const normalized = SAMPLE_STRAPI_LEADS.map(normalizeStrapiLead);
    const { filters } = parseAnalyticsFilters({
      attributionMode: "first_touch",
      page: "1",
      pageSize: "2",
    });

    const firstTouchReport = buildLeadReportDataset(normalized, filters);
    expect(firstTouchReport.summary.totalLeads).toBe(3);
    expect(firstTouchReport.summary.verifiedLeads).toBe(2);
    expect(firstTouchReport.summary.attributableLeads).toBe(2);
    expect(firstTouchReport.summary.topSource).toBe("linkedin");
    expect(firstTouchReport.summary.topCampaign).toBe("ai_integration_launch");
    expect(firstTouchReport.pagination.totalPages).toBe(2);
    expect(firstTouchReport.leads).toHaveLength(2);
    expect(firstTouchReport.byCountry.map((c) => c.countryLabel)).toContain(
      "United Kingdom (+44)"
    );

    const { filters: latestFilters } = parseAnalyticsFilters({
      attributionMode: "latest_touch",
      campaign: "cloud_migration_campaign",
    });
    const filteredLatest = buildLeadReportDataset(normalized, latestFilters);
    expect(filteredLatest.summary.totalLeads).toBe(1);
    expect(filteredLatest.leads[0]?.leadCode).toBe("NV-20261202-BBB222");
  });

  it("neutralizes spreadsheet formula injection in CSV export cells", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("\"'=SUM(A1:A2)\"");
    expect(escapeCsvCell("+1234")).toBe("\"'+1234\"");
    expect(escapeCsvCell("-evil")).toBe("\"'-evil\"");
    expect(escapeCsvCell("@cmd")).toBe("\"'@cmd\"");

    const csv = exportLeadsToCsv(SAMPLE_STRAPI_LEADS.map(normalizeStrapiLead));
    expect(csv).toContain("\"'=CMD|'/C calc'!A0\"");
    expect(csv).toContain("\"'+Globex Corp\"");
    expect(csv).toContain("Lead Code");
    expect(csv).toContain("First Touch Campaign");
  });

  it("returns unavailable status when GA4 Data API env vars are missing and queries GA4 Data API v1 when configured", async () => {
    delete process.env.GA4_PROPERTY_ID;
    delete process.env.GA4_CLIENT_EMAIL;
    delete process.env.GA4_PRIVATE_KEY;

    const unconfigured = await fetchGa4AnalyticsSummary();
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.available).toBe(false);

    const { privateKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
      publicKeyEncoding: { type: "spki", format: "pem" },
    });

    process.env.GA4_PROPERTY_ID = "123456789";
    process.env.GA4_CLIENT_EMAIL =
      "analytics-reader@navosys.iam.gserviceaccount.com";
    process.env.GA4_PRIVATE_KEY = privateKey.replace(/\n/g, "\\n");

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "mock-ga4-token", expires_in: 3600 }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }

      const body = JSON.parse(String(init?.body || "{}")) as {
        dimensions?: Array<{ name: string }>;
      };
      const dims = (body.dimensions || []).map((d) => d.name);

      if (dims.length === 0) {
        return new Response(
          JSON.stringify({
            rows: [
              {
                metricValues: [
                  { value: "420" },
                  { value: "500" },
                  { value: "1280" },
                  { value: "350" },
                ],
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (dims[0] === "sessionSource") {
        return new Response(
          JSON.stringify({
            rows: [
              {
                dimensionValues: [
                  { value: "linkedin" },
                  { value: "organic_social" },
                ],
                metricValues: [{ value: "200" }, { value: "170" }],
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ rows: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    global.fetch = fetchMock as typeof fetch;

    const ga4Result = await fetchGa4AnalyticsSummary({
      startDate: "2026-12-01",
      endDate: "2026-12-03",
    });
    expect(ga4Result.configured).toBe(true);
    expect(ga4Result.available).toBe(true);
    if (ga4Result.available) {
      expect(ga4Result.overview.sessions).toBe(500);
      expect(ga4Result.sources[0]?.source).toBe("linkedin");
    }
  });

  it("returns combined analytics report from authenticated /api/admin/analytics/report endpoint and renders dashboard", async () => {
    vi.spyOn(strapiAdminAuth, "getAuthenticatedAdminUser").mockResolvedValue({
      id: 1,
      email: "admin@navosys.in",
      name: "Admin User",
      roles: ["strapi-super-admin"],
      strapiToken: "mock-admin-jwt",
      exp: Date.now() + 60_000,
    });

    process.env.STRAPI_URL = "http://127.0.0.1:1337";
    process.env.STRAPI_API_TOKEN = "mock-server-token";

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/leads")) {
        return new Response(
          JSON.stringify({
            data: SAMPLE_STRAPI_LEADS,
            meta: { pagination: { page: 1, pageCount: 1, total: 3 } },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    const apiResponse = await reportApiGet(
      new Request(
        "https://navosys.in/api/admin/analytics/report?attributionMode=first_touch"
      )
    );
    expect(apiResponse.status).toBe(200);
    const payload = await apiResponse.json();
    expect(payload.ok).toBe(true);
    expect(payload.summary.totalLeads).toBe(3);
    expect(payload.summary.leadToSessionConversionRate.valuePercent).toBeNull();
    expect(payload.ga4.available).toBe(false);

    render(<AnalyticsDashboardClient initialData={payload} />);
    expect(screen.getByText("NAVOSYS Analytics Dashboard")).toBeInTheDocument();
    expect(
      screen.getByText("GA4 Data API visitor metrics unavailable")
    ).toBeInTheDocument();
    expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Export CSV/i })
    ).toHaveAttribute(
      "href",
      expect.stringContaining("/api/admin/analytics/export?")
    );

    fireEvent.click(screen.getByRole("button", { name: "Latest-Touch" }));
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/admin/analytics/report?"),
        expect.objectContaining({ cache: "no-store" })
      );
    });
  });
});
