import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as leadsPost } from "@/app/api/leads/route";
import { POST as unverifiedPost } from "@/app/api/leads/unverified/route";
import { LeadCaptureForm } from "@/components/forms";
import {
  ATTRIBUTION_COOKIE_NAME,
  recordAttributionVisit,
  resetTransientAttributionForTests,
} from "@/lib/analytics/attribution";
import {
  CONSENT_COOKIE_NAME,
  saveConsentChoice,
} from "@/lib/analytics/consent";
import { resetGaTrackingStateForTests } from "@/lib/analytics/ga4";
import { resetLeadRateLimiterForTests } from "@/lib/validation/leads";
import { createOtpChallenge } from "@/lib/validation/otp";
import type { CmsFormDefinition } from "@/types/cms";

const QUOTE_FORM_DEF: CmsFormDefinition = {
  formKind: "quote",
  title: "Get Quote",
  slug: "get-quote",
  eyebrow: "Estimate",
  heading: "Request Quote",
  intro: "Scope your project.",
  submitLabel: "Request Quote",
  successHeading: "Quote Logged",
  successBody: "Done.",
  privacyConsentText: "Consent accepted.",
  fieldsConfig: [
    { name: "fullName", label: "Full Name", type: "text", required: true },
    { name: "workEmail", label: "Work Email", type: "email", required: true },
    { name: "phone", label: "Mobile Number", type: "tel", required: true },
    { name: "company", label: "Organization", type: "text", required: true },
    { name: "message", label: "Scope Summary", type: "textarea", required: true },
  ],
  selectOptions: {},
};

const CONSULT_FORM_DEF: CmsFormDefinition = {
  ...QUOTE_FORM_DEF,
  formKind: "consultation",
  title: "Book Consultation",
  slug: "book-consultation",
  submitLabel: "Request Consultation",
  successHeading: "Consultation Logged",
};

function clearCookies() {
  document.cookie = `${CONSENT_COOKIE_NAME}=; Path=/; Max-Age=0`;
  document.cookie = `${ATTRIBUTION_COOKIE_NAME}=; Path=/; Max-Age=0`;
}

describe("Phase 3 & 5 — Lead Attribution Integration & GA4 Conversion Events", () => {
  afterEach(() => {
    clearCookies();
    resetTransientAttributionForTests();
    resetGaTrackingStateForTests();
    resetLeadRateLimiterForTests();
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    delete window.gtag;
    delete window.dataLayer;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("attaches validated first-touch and latest-touch attribution snapshots to Strapi lead records", async () => {
    vi.stubEnv("STRAPI_URL", "http://127.0.0.1:1337");
    vi.stubEnv("STRAPI_API_TOKEN", "server-token");
    vi.stubEnv("OTP_SIGNING_SECRET", "otp-secret");

    let savedLeadBody: Record<string, unknown> = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/api/form-definitions")) {
          return new Response(JSON.stringify({ data: [QUOTE_FORM_DEF] }), {
            status: 200,
          });
        }
        if (url.includes("/api/leads")) {
          savedLeadBody = JSON.parse(String(init?.body || "{}")) as Record<
            string,
            unknown
          >;
          return new Response(
            JSON.stringify({ data: { id: 42, documentId: "lead-42" } }),
            { status: 201 }
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      })
    );

    const challenge = createOtpChallenge({
      phone: "+919876543210",
      email: "meera@enterprise.in",
      formKind: "quote",
      channel: "email",
    });

    const response = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.55",
        },
        body: JSON.stringify({
          formKind: "quote",
          fullName: "Meera Nair",
          workEmail: "meera@enterprise.in",
          countryCode: "+91",
          phone: "9876543210",
          company: "Enterprise Systems",
          serviceInterest: "ai-integration",
          message: "Looking for RAG and workflow integration.",
          consentAccepted: true,
          startedAt: Date.now() - 5000,
          sourcePath: "/contact/get-quote",
          otpToken: challenge.otpToken,
          otpCode: challenge.code,
          attribution: {
            first_touch: {
              utm_source: "LinkedIn",
              utm_medium: "Organic Social",
              utm_campaign: "AI Integration Launch",
              utm_content: "founder_post_01",
              utm_term: "ai_automation",
              traffic_category: "utm_campaign",
              landing_page: "/services/ai-integration",
              referrer: "https://www.linkedin.com/",
              timestamp: "2026-12-01T10:00:00.000Z",
            },
            latest_touch: {
              utm_source: "Google",
              utm_medium: "cpc",
              utm_campaign: "AI Agents Promotion",
              traffic_category: "utm_campaign",
              landing_page: "/services/ai-agents",
              timestamp: "2026-12-02T12:00:00.000Z",
            },
          },
        }),
      })
    );

    expect(response.status).toBe(201);
    const data = (savedLeadBody.data || {}) as Record<string, unknown>;
    expect(data.utmSource).toBe("google");
    expect(data.utmMedium).toBe("cpc");
    expect(data.utmCampaign).toBe("ai_agents_promotion");
    expect(data.landingPage).toBe("/services/ai-integration");
    expect(data.attributionSchemaVersion).toBe("1.0");
    expect(data.firstTouchAttribution).toMatchObject({
      utm_source: "linkedin",
      utm_campaign: "ai_integration_launch",
      landing_page: "/services/ai-integration",
    });
    expect(data.latestTouchAttribution).toMatchObject({
      utm_source: "google",
      utm_medium: "cpc",
    });
  });

  it("attaches attribution to unverified timeout leads and degrades gracefully without UTMs", async () => {
    vi.stubEnv("STRAPI_URL", "http://127.0.0.1:1337");
    vi.stubEnv("STRAPI_API_TOKEN", "server-token");
    vi.stubEnv("OTP_SIGNING_SECRET", "otp-secret");

    let savedUnverified: Record<string, unknown> = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        savedUnverified = JSON.parse(String(init?.body || "{}")) as Record<
          string,
          unknown
        >;
        return new Response(
          JSON.stringify({ data: { id: 9, documentId: "doc-unv-9" } }),
          { status: 201 }
        );
      })
    );

    const challenge = createOtpChallenge({
      phone: "+14155550199",
      email: "lead@uscorp.com",
      formKind: "consultation",
      channel: "email",
    });

    const cookiePayload = encodeURIComponent(
      JSON.stringify({
        attribution_schema_version: "1.0",
        first_touch: {
          utm_source: "upwork",
          utm_medium: "referral",
          utm_campaign: "us_business_outreach",
          traffic_category: "utm_campaign",
          landing_page: "/services/cloud-migration",
        },
        latest_touch: {
          utm_source: "upwork",
          utm_medium: "referral",
          utm_campaign: "us_business_outreach",
          traffic_category: "utm_campaign",
          landing_page: "/services/cloud-migration",
        },
      })
    );

    const res = await unverifiedPost(
      new Request("http://localhost:3000/api/leads/unverified", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.44",
          cookie: `${ATTRIBUTION_COOKIE_NAME}=${cookiePayload}`,
        },
        body: JSON.stringify({
          formKind: "consultation",
          fullName: "Jordan Lee",
          workEmail: "lead@uscorp.com",
          countryCode: "+1",
          phone: "4155550199",
          otpToken: challenge.otpToken,
          sourcePath: "/contact/book-consultation",
        }),
      })
    );

    expect(res.status).toBe(201);
    const payload = (savedUnverified.data || {}) as Record<string, unknown>;
    expect(payload.utmSource).toBe("upwork");
    expect(payload.utmCampaign).toBe("us_business_outreach");
    expect(payload.landingPage).toBe("/services/cloud-migration");
  });

  it("fires contact_form_start once and fires conversion events only after successful submission with zero PII", async () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-NAVOSYS01";
    saveConsentChoice("granted");
    window.dataLayer = [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };

    recordAttributionVisit({
      pagePath: "/services/ai-integration",
      fullUrl:
        "https://navosys.in/services/ai-integration?utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_launch",
      searchParams: new URLSearchParams(
        "utm_source=linkedin&utm_medium=organic_social&utm_campaign=ai_launch"
      ),
      currentHost: "navosys.in",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/leads/otp/send")) {
          return new Response(
            JSON.stringify({ ok: true, otpToken: "tok-1", deliveryChannel: "email" }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            ok: true,
            leadCode: "NV-20261203-999999",
            verificationStatus: "verified",
            heading: "Consultation Logged",
            message: "Done.",
          }),
          { status: 201 }
        );
      })
    );

    render(
      <LeadCaptureForm
        definition={CONSULT_FORM_DEF}
        services={[]}
        industries={[]}
        prefill={{ service: "ai-integration" }}
        sourcePath="/contact/book-consultation"
      />
    );

    // Failed validation submit must NOT emit conversion events
    fireEvent.click(
      screen.getByRole("button", { name: "Request Consultation" })
    );
    expect(
      (window.dataLayer as unknown[][]).filter(
        (c) =>
          c[0] === "event" &&
          (c[1] === "lead_form_submit" || c[1] === "consultation_request")
      )
    ).toHaveLength(0);

    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Arjun Mehta" },
    });
    fireEvent.change(screen.getByLabelText(/Work Email/), {
      target: { value: "arjun@acme.in" },
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByLabelText(/Organization/), {
      target: { value: "Acme Tech" },
    });
    fireEvent.change(screen.getByLabelText(/Scope Summary/), {
      target: { value: "Discussing AI agent rollout." },
    });
    fireEvent.click(screen.getByRole("checkbox"));

    fireEvent.click(
      screen.getByRole("button", { name: "Request Consultation" })
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Verification OTP/)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Verification OTP/), {
      target: { value: "123456" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Request Consultation" })
    );

    await waitFor(() => {
      expect(screen.getByText(/Reference ID: NV-20261203-999999/)).toBeInTheDocument();
    });

    const events = (window.dataLayer as unknown[][]).filter(
      (c) => c[0] === "event"
    );
    const formStarts = events.filter((c) => c[1] === "contact_form_start");
    const leadSubmits = events.filter((c) => c[1] === "lead_form_submit");
    const consultSubmits = events.filter(
      (c) => c[1] === "consultation_request"
    );

    expect(formStarts).toHaveLength(1);
    expect(leadSubmits).toHaveLength(1);
    expect(consultSubmits).toHaveLength(1);

    const payloadJson = JSON.stringify(events);
    expect(payloadJson).not.toContain("arjun@acme.in");
    expect(payloadJson).not.toContain("9876543210");
    expect(payloadJson).not.toContain("Arjun Mehta");
    expect(leadSubmits[0][2]).toMatchObject({
      form_type: "consultation",
      source: "linkedin",
      campaign: "ai_launch",
    });
  });
});
