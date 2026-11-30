import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import nodemailer from "nodemailer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as otpSendPost } from "@/app/api/leads/otp/send/route";
import { POST as leadsPost } from "@/app/api/leads/route";
import { POST as unverifiedPost } from "@/app/api/leads/unverified/route";
import { LeadCaptureForm } from "@/components/forms";
import { getFormDefinition } from "@/lib/strapi/forms";
import { resetLeadRateLimiterForTests } from "@/lib/validation/leads";
import {
  createOtpChallenge,
  verifyOtpChallenge,
} from "@/lib/validation/otp";
import { normalizePhoneNumber } from "@/lib/validation/phone";
import type { CmsFormDefinition } from "@/types/cms";

const QUOTE_WITH_PHONE_DEF: CmsFormDefinition = {
  formKind: "quote",
  title: "Get a Project Quote Form",
  slug: "get-quote",
  eyebrow: "Estimate",
  heading: "Request a Tailored Engineering Quote",
  intro: "Tell us your scope.",
  submitLabel: "Request Quote",
  successHeading: "Quote Request Recorded",
  successBody: "Saved cleanly.",
  privacyConsentText: "I consent to NAVOSYS processing these details.",
  fieldsConfig: [
    { name: "fullName", label: "Full Name", type: "text", required: true },
    { name: "workEmail", label: "Work Email", type: "email", required: true },
    {
      name: "phone",
      label: "Mobile Number",
      type: "tel",
      required: true,
      placeholder: "Enter mobile number",
    },
    { name: "company", label: "Organization", type: "text", required: true },
    { name: "message", label: "Scope Summary", type: "textarea", required: true },
  ],
  selectOptions: {},
};

describe("Mobile Number + Country Code + OTP Verification & Unverified Lead Capture", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetLeadRateLimiterForTests();
  });

  it("normalizes country codes + national numbers and verifies stateless HMAC OTP challenges", () => {
    expect(normalizePhoneNumber("+91", "98765 43210")).toEqual({
      ok: true,
      countryCode: "+91",
      digits: "9876543210",
      e164: "+919876543210",
    });

    expect(normalizePhoneNumber("+1", "(415) 555-0199")).toEqual({
      ok: true,
      countryCode: "+1",
      digits: "4155550199",
      e164: "+14155550199",
    });

    expect(normalizePhoneNumber("+91", "123")).toMatchObject({ ok: false });

    const now = 1_700_000_000_000;
    const challenge = createOtpChallenge({
      phone: "+919876543210",
      email: "user@company.in",
      formKind: "quote",
      channel: "email",
      nowMs: now,
      ttlMs: 60_000,
    });

    expect(challenge.code).toMatch(/^\d{6}$/);

    expect(
      verifyOtpChallenge({
        otpToken: challenge.otpToken,
        otpCode: challenge.code,
        phone: "+919876543210",
        email: "user@company.in",
        formKind: "quote",
        nowMs: now + 5_000,
      })
    ).toEqual({ ok: true });

    expect(
      verifyOtpChallenge({
        otpToken: challenge.otpToken,
        otpCode: "000000",
        phone: "+919876543210",
        email: "user@company.in",
        formKind: "quote",
        nowMs: now + 5_000,
      }).ok
    ).toBe(false);

    expect(
      verifyOtpChallenge({
        otpToken: challenge.otpToken,
        otpCode: challenge.code,
        phone: "+919876543210",
        email: "user@company.in",
        formKind: "quote",
        nowMs: now + 120_000,
      }).ok
    ).toBe(false);
  });

  it("ensures Mobile Number field exists across all 4 forms including legacy CMS definitions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: [
              {
                ...QUOTE_WITH_PHONE_DEF,
                fieldsConfig: QUOTE_WITH_PHONE_DEF.fieldsConfig.filter(
                  (f) => f.name !== "phone"
                ),
              },
            ],
          }),
          { status: 200 }
        )
      )
    );

    const quoteDef = await getFormDefinition("quote");
    expect(quoteDef.fieldsConfig.some((f) => f.name === "phone")).toBe(true);
  });

  it("sends OTP via SMTP, captures unverified partial lead, and upgrades to verified lead on valid OTP submission", async () => {
    vi.stubEnv("SMTP_HOST", "smtp.gmail.com");
    vi.stubEnv("SMTP_USER", "alerts@navosys.in");
    vi.stubEnv("SMTP_PASS", "app-secret");
    vi.stubEnv("LEAD_NOTIFICATION_TO", "sales@navosys.in");
    vi.stubEnv("STRAPI_URL", "http://127.0.0.1:1337");
    vi.stubEnv("STRAPI_API_TOKEN", "server-lead-token");
    vi.stubEnv("OTP_SIGNING_SECRET", "test-otp-signing-secret");

    let capturedOtpCode = "";
    const sendMailSpy = vi
      .fn()
      .mockImplementation(async (mail: { text?: string; subject?: string }) => {
        const match = mail.text?.match(/:\s*(\d{6})/);
        if (match?.[1]) {
          capturedOtpCode = match[1];
        }
        return { messageId: "msg-otp-1" };
      });

    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      sendMail: sendMailSpy,
    } as unknown as ReturnType<typeof nodemailer.createTransport>);

    const strapiCalls: Array<{ method: string; url: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || "GET";
        if (url.includes("/api/form-definitions")) {
          return new Response(
            JSON.stringify({ data: [QUOTE_WITH_PHONE_DEF] }),
            { status: 200 }
          );
        }
        if (url.includes("/api/leads")) {
          const parsedBody = init?.body
            ? (JSON.parse(String(init.body)) as Record<string, unknown>)
            : {};
          strapiCalls.push({ method, url, body: parsedBody });
          return new Response(
            JSON.stringify({ data: { id: 10, documentId: "lead-doc-10" } }),
            { status: method === "PUT" ? 200 : 201 }
          );
        }
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      })
    );

    const otpRes = await otpSendPost(
      new Request("http://localhost:3000/api/leads/otp/send", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.1" },
        body: JSON.stringify({
          formKind: "quote",
          countryCode: "+91",
          phone: "9876543210",
          workEmail: "client@acme.in",
          fullName: "Aarav Shah",
        }),
      })
    );

    expect(otpRes.status).toBe(200);
    const otpJson = (await otpRes.json()) as {
      ok: boolean;
      otpToken: string;
      normalizedPhone: string;
      code?: string;
    };
    expect(otpJson.ok).toBe(true);
    expect(otpJson.normalizedPhone).toBe("+919876543210");
    expect(otpJson.code).toBeUndefined();
    expect(capturedOtpCode).toMatch(/^\d{6}$/);

    // Simulate timeout conversion to unverified lead before OTP completion
    const unverifiedRes = await unverifiedPost(
      new Request("http://localhost:3000/api/leads/unverified", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.1" },
        body: JSON.stringify({
          formKind: "quote",
          countryCode: "+91",
          phone: "9876543210",
          workEmail: "client@acme.in",
          fullName: "Aarav Shah",
          otpToken: otpJson.otpToken,
          sourcePath: "/contact/get-quote",
        }),
      })
    );

    expect(unverifiedRes.status).toBe(201);
    const unverifiedJson = (await unverifiedRes.json()) as {
      ok: boolean;
      leadCode: string;
      documentId: string;
      verificationStatus: string;
    };
    expect(unverifiedJson.verificationStatus).toBe("unverified");
    expect(unverifiedJson.documentId).toBe("lead-doc-10");

    // Wrong OTP should fail cleanly with 400
    const badOtpSubmit = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.2" },
        body: JSON.stringify({
          formKind: "quote",
          fullName: "Aarav Shah",
          workEmail: "client@acme.in",
          countryCode: "+91",
          phone: "9876543210",
          company: "Acme Systems",
          message: "Need cloud architecture quote for Q2 migration.",
          consentAccepted: true,
          startedAt: Date.now() - 5000,
          otpToken: otpJson.otpToken,
          otpCode: "000000",
        }),
      })
    );
    expect(badOtpSubmit.status).toBe(400);

    // Valid OTP upgrades the existing unverified Strapi record via PUT to verified
    const verifiedSubmit = await leadsPost(
      new Request("http://localhost:3000/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.2" },
        body: JSON.stringify({
          formKind: "quote",
          fullName: "Aarav Shah",
          workEmail: "client@acme.in",
          countryCode: "+91",
          phone: "9876543210",
          company: "Acme Systems",
          message: "Need cloud architecture quote for Q2 migration.",
          consentAccepted: true,
          startedAt: Date.now() - 5000,
          otpToken: otpJson.otpToken,
          otpCode: capturedOtpCode,
          unverifiedLeadDocumentId: unverifiedJson.documentId,
          unverifiedLeadCode: unverifiedJson.leadCode,
        }),
      })
    );

    expect(verifiedSubmit.status).toBe(201);
    const verifiedJson = (await verifiedSubmit.json()) as {
      ok: boolean;
      verificationStatus: string;
    };
    expect(verifiedJson.verificationStatus).toBe("verified");

    const upgradeCall = strapiCalls.find((c) => c.method === "PUT");
    expect(upgradeCall?.url).toContain("/api/leads/lead-doc-10");
    expect(
      (upgradeCall?.body.data as { verificationStatus?: string }).verificationStatus
    ).toBe("verified");
  });

  it("renders a single form-label button (Request Quote -> OTP input -> disabled Request Quote -> enabled after 6-digit OTP) and auto-records unverified lead after timeout", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/leads/otp/send")) {
        return new Response(
          JSON.stringify({
            ok: true,
            otpToken: "signed-test-token",
            normalizedPhone: "+14155550199",
            deliveryChannel: "email",
            maskedTarget: "ab**@company.com",
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/leads/unverified")) {
        return new Response(
          JSON.stringify({
            ok: true,
            leadCode: "NV-20261130-UNVER1",
            documentId: "doc-unver-1",
            verificationStatus: "unverified",
          }),
          { status: 201 }
        );
      }
      if (url.includes("/api/leads")) {
        return new Response(
          JSON.stringify({
            ok: true,
            leadCode: "NV-20261130-VER01",
            verificationStatus: "verified",
            heading: "Quote Request Recorded",
            message: "Saved cleanly.",
          }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LeadCaptureForm
        definition={QUOTE_WITH_PHONE_DEF}
        services={[]}
        industries={[]}
        prefill={{}}
        sourcePath="/contact/get-quote"
        unverifiedTimeoutMs={30}
      />
    );

    // Initially only ONE button showing actual form submitLabel ("Request Quote")
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Request Quote" })).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Get OTP" })
    ).not.toBeInTheDocument();

    const countrySelect = screen.getByLabelText("Country code");
    expect(countrySelect).toHaveValue("+91");

    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Abhishek Sen" },
    });
    fireEvent.change(countrySelect, { target: { value: "+1" } });
    fireEvent.change(screen.getByLabelText(/Work Email/), {
      target: { value: "abhishek@company.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/), {
      target: { value: "4155550199" },
    });
    fireEvent.change(screen.getByLabelText(/Organization/), {
      target: { value: "Acme Systems" },
    });
    fireEvent.change(screen.getByLabelText(/Scope Summary/), {
      target: { value: "Planning cloud migration and architecture scoping." },
    });
    fireEvent.click(screen.getByRole("checkbox"));

    fireEvent.click(screen.getByRole("button", { name: "Request Quote" }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Verification OTP/)).toBeInTheDocument();
    });

    // Still only ONE button keeping "Request Quote" label, now disabled until 6 digits entered
    expect(screen.getAllByRole("button")).toHaveLength(1);
    const submitBtn = screen.getByRole("button", { name: "Request Quote" });
    expect(submitBtn).toBeDisabled();

    // Auto-unverified timeout fires when OTP is left empty
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([req]) =>
          String(req).includes("/api/leads/unverified")
        )
      ).toBe(true);
    });

    // Typing 6 digits enables the transformed "Request Quote" button
    fireEvent.change(screen.getByLabelText(/Verification OTP/), {
      target: { value: "123456" },
    });
    expect(screen.getByRole("button", { name: "Request Quote" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Request Quote" }));

    await waitFor(() => {
      expect(screen.getByText("Verified Lead")).toBeInTheDocument();
    });
    expect(screen.getByText(/Reference ID: NV-20261130-VER01/)).toBeInTheDocument();
  });
});
