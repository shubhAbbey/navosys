import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as leadsPost } from "@/app/api/leads/route";
import { LeadCaptureForm } from "@/components/forms";
import { ArticleDetailView, InsightsCatalog } from "@/components/insights";
import {
  checkLeadRateLimit,
  normalizeLeadPrefill,
  resetLeadRateLimiterForTests,
  validateLeadSubmission,
} from "@/lib/validation/leads";
import type {
  CmsArticle,
  CmsArticleSummary,
  CmsFormDefinition,
  CmsServiceSummary,
} from "@/types/cms";

const SAMPLE_ARTICLE_SUMMARY: CmsArticleSummary = {
  documentId: "art-1",
  title: "Structuring Cloud Migrations in Bounded, Rehearsed Waves",
  slug: "phased-cloud-migration-checklists",
  fullPath: "/insights/phased-cloud-migration-checklists",
  excerpt: "Why wave sequencing and IaC landing zones reduce cutover risk.",
  featuredImage: null,
  publishedDate: "2026-11-10",
  readingTimeMinutes: 6,
  category: { name: "Cloud & Infrastructure", slug: "cloud-and-infrastructure" },
  tags: [{ name: "Cloud Migration", slug: "cloud-migration" }],
  author: {
    name: "NAVOSYS Architecture & Security Practice",
    slug: "navosys-architecture-group",
    roleTitle: "Cloud, Security & Modernization Practice",
    isEditorialTeam: true,
  },
  isFeatured: true,
  isIndexable: true,
};

const SAMPLE_ARTICLE_DETAIL: CmsArticle = {
  ...SAMPLE_ARTICLE_SUMMARY,
  content:
    "## Start With Dependencies\n\nMap network boundaries early.\n\n- Rehearse database replication\n- Verify rollback timing",
  relatedArticles: [],
  relatedServices: [
    {
      title: "Cloud Migration",
      slug: "cloud-migration",
      fullPath: "/services/cloud-migration",
      pillar: "cloud-and-it",
      summary: "Phased workload transitions.",
      featuredImage: null,
      order: 11,
      isFeatured: false,
      isIndexable: true,
    },
  ],
  relatedIndustries: [],
  primaryCta: null,
  secondaryCta: null,
  seo: null,
};

const SAMPLE_SERVICES: CmsServiceSummary[] = [
  {
    title: "Cloud Migration",
    slug: "cloud-migration",
    fullPath: "/services/cloud-migration",
    pillar: "cloud-and-it",
    summary: "Phased transitions.",
    featuredImage: null,
    order: 11,
    isFeatured: false,
    isIndexable: true,
  },
];

const QUOTE_FORM_DEF: CmsFormDefinition = {
  formKind: "quote",
  title: "Get a Quote Form",
  slug: "get-quote",
  eyebrow: "Estimate",
  heading: "Request a Tailored Engineering Quote",
  intro: "Tell us your service and constraints.",
  submitLabel: "Request Quote",
  successHeading: "Quote Request Recorded",
  successBody: "Thank you. Your project parameters are saved securely.",
  privacyConsentText:
    "I consent to NAVOSYS processing these details to prepare an engineering quote.",
  fieldsConfig: [
    { name: "fullName", label: "Full Name", type: "text", required: true },
    { name: "workEmail", label: "Work Email", type: "email", required: true },
    { name: "company", label: "Organization", type: "text", required: true },
    { name: "serviceInterest", label: "Primary Service", type: "service-select", required: false },
    { name: "message", label: "Scope Summary", type: "textarea", required: true },
  ],
  selectOptions: {},
};

describe("P16 Insights, Categories, Tags, Search & Article Detail", () => {
  it("renders InsightsCatalog with search form, category/tag filter links, pagination, and reads ArticleDetailView", () => {
    const { rerender } = render(
      <InsightsCatalog
        articles={[SAMPLE_ARTICLE_SUMMARY]}
        categories={[
          { name: "Cloud & Infrastructure", slug: "cloud-and-infrastructure" },
        ]}
        tags={[{ name: "Cloud Migration", slug: "cloud-migration" }]}
        activeFilters={{ q: "migration" }}
        pagination={{ page: 1, pageSize: 6, pageCount: 2, total: 8 }}
      />
    );

    expect(
      screen.getByRole("search", { name: "Search insights articles" })
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("migration")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Cloud & Infrastructure" })
    ).toHaveAttribute(
      "href",
      "/insights?q=migration&category=cloud-and-infrastructure"
    );
    expect(
      screen.getByRole("navigation", { name: "Insights pagination" })
    ).toHaveTextContent("Page 1 of 2");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/insights?q=migration&page=2"
    );

    rerender(<ArticleDetailView article={SAMPLE_ARTICLE_DETAIL} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Structuring Cloud Migrations in Bounded, Rehearsed Waves"
    );
    expect(
      screen.getByText("NAVOSYS Architecture & Security Practice")
    ).toBeInTheDocument();
    expect(screen.getByText("Rehearse database replication")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Explore service" })
    ).toHaveAttribute("href", "/services/cloud-migration");
  });
});

describe("P17 Lead Validation, Safe Prefill, Rate Limiting & Restricted Submission", () => {
  afterEach(() => {
    resetLeadRateLimiterForTests();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("enforces required fields, strips unsafe HTML, blocks honeypot/fast-bot spam, and safely filters prefill params", () => {
    const prefill = normalizeLeadPrefill(
      {
        service: "cloud-migration",
        industry: "<script>alert(1)</script>",
        utm_source: "linkedin",
      },
      {
        allowedServices: ["cloud-migration"],
        allowedIndustries: ["financial-services"],
      }
    );
    expect(prefill.service).toBe("cloud-migration");
    expect(prefill.industry).toBe("");
    expect(prefill.utmSource).toBe("linkedin");

    const spam = validateLeadSubmission({
      formKind: "quote",
      fullName: "Bot",
      workEmail: "bot@example.com",
      company: "SpamCorp",
      message: "Automated submission test",
      consentAccepted: true,
      honeypot: "https://spam.example",
      startedAt: Date.now() - 5000,
    });
    expect(spam.ok).toBe(false);
    if (!spam.ok) expect(spam.spamDetected).toBe(true);

    const fastSubmit = validateLeadSubmission(
      {
        formKind: "contact",
        fullName: "Fast Bot",
        workEmail: "fast@example.com",
        message: "Automated fast submission.",
        consentAccepted: true,
        startedAt: 1000,
      },
      undefined,
      { nowMs: 1200, minDwellMs: 1200 }
    );
    expect(fastSubmit.ok).toBe(false);
    if (!fastSubmit.ok) expect(fastSubmit.spamDetected).toBe(true);

    const valid = validateLeadSubmission({
      formKind: "quote",
      fullName: "<b>Asha Rao</b>",
      workEmail: "ASHA@Example.IN",
      company: "MidMarket Ops",
      message: "Need phased cloud migration and IaC setup for 2 environments.",
      consentAccepted: true,
      startedAt: Date.now() - 5000,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.fullName).toBe("Asha Rao");
      expect(valid.data.workEmail).toBe("asha@example.in");
    }
  });

  it("rate-limits repeated submissions and forwards valid POST /api/leads to restricted Strapi API", async () => {
    vi.stubEnv("STRAPI_URL", "http://127.0.0.1:1337");
    vi.stubEnv("STRAPI_API_TOKEN", "server-lead-writer-token");

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/form-definitions")) {
        return new Response(JSON.stringify({ data: [QUOTE_FORM_DEF] }), {
          status: 200,
        });
      }
      if (url.includes("/api/leads")) {
        return new Response(JSON.stringify({ data: { id: 1 } }), {
          status: 201,
        });
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({
          formKind: "quote",
          fullName: "Rohan Verma",
          workEmail: "rohan@company.in",
          countryCode: "+91",
          phone: "9876543210",
          company: "Verma Logistics",
          serviceInterest: "cloud-migration",
          message: "Looking for an estimate on staged cloud migration.",
          consentAccepted: true,
          startedAt: Date.now() - 5000,
        }),
      })
    );

    expect(response.status).toBe(201);
    const json = (await response.json()) as { ok: boolean; leadCode: string };
    expect(json.ok).toBe(true);
    expect(json.leadCode).toMatch(/^NV-\d{8}-[A-F0-9]{6}$/);

    // Verify 429 rate-limit response on exceeding window
    for (let i = 0; i < 4; i++) {
      checkLeadRateLimit("leads:203.0.113.10");
    }
    const blocked = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({ formKind: "contact" }),
      })
    );
    expect(blocked.status).toBe(429);
  });

  it("renders LeadCaptureForm with prefilled service, enforces consent, and submits cleanly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            ok: true,
            leadCode: "NV-20261129-TEST01",
            heading: "Quote Request Recorded",
            message: "Saved cleanly.",
          }),
          { status: 201 }
        )
      )
    );

    render(
      <LeadCaptureForm
        definition={QUOTE_FORM_DEF}
        services={SAMPLE_SERVICES}
        industries={[]}
        prefill={{ service: "cloud-migration", utmSource: "docs" }}
        sourcePath="/contact/get-quote"
      />
    );

    expect(screen.getByLabelText(/Primary Service/)).toHaveValue(
      "cloud-migration"
    );

    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Neha Kulkarni" },
    });
    fireEvent.change(screen.getByLabelText(/Work Email/), {
      target: { value: "neha@enterprise.in" },
    });
    fireEvent.change(screen.getByLabelText(/Organization/), {
      target: { value: "Enterprise Co" },
    });
    fireEvent.change(screen.getByLabelText(/Scope Summary/), {
      target: { value: "Planning a cloud readiness & IaC transition this quarter." },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Request Quote" }));

    await waitFor(() => {
      expect(screen.getByText("Quote Request Recorded")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Reference ID: NV-20261129-TEST01/)
    ).toBeInTheDocument();
  });
});
