import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { resolveServerLeadAttribution } from "@/lib/analytics/server-attribution";
import { sendLeadNotification } from "@/lib/notifications/lead-mailer";
import { getStrapiBaseUrl } from "@/lib/strapi/client";
import { getFormDefinition } from "@/lib/strapi/forms";
import {
  checkLeadRateLimit,
  type RawLeadPayload,
  sanitizeLeadText,
  validateLeadSubmission,
} from "@/lib/validation/leads";
import { verifyOtpChallenge } from "@/lib/validation/otp";
import type { LeadFormKind } from "@/types/cms";

function buildLeadCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `NV-${datePart}-${suffix}`;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local-client";
}

export async function POST(request: Request): Promise<Response> {
  const clientIp = getClientIp(request);
  const rate = checkLeadRateLimit(`leads:${clientIp}`);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "Too many submissions from this network. Please wait and retry.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: RawLeadPayload & {
    otpToken?: unknown;
    otpCode?: unknown;
    unverifiedLeadDocumentId?: unknown;
    unverifiedLeadCode?: unknown;
    attribution?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const formKind: LeadFormKind =
    typeof body.formKind === "string" &&
    ["contact", "quote", "consultation", "assessment"].includes(body.formKind)
      ? (body.formKind as LeadFormKind)
      : "contact";

  const formDef = await getFormDefinition(formKind);
  const validation = validateLeadSubmission(body, formDef.fieldsConfig);

  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        message: validation.message,
        errors: validation.errors,
      },
      { status: validation.status }
    );
  }

  const submittedOtpCode = sanitizeLeadText(body.otpCode, 12);
  let verificationStatus: "verified" | "unverified" = "unverified";
  let verifiedAt: string | null = null;

  if (submittedOtpCode.length > 0) {
    const otpVerification = verifyOtpChallenge({
      otpToken: body.otpToken,
      otpCode: submittedOtpCode,
      phone: validation.data.phone,
      email: validation.data.workEmail,
      formKind: validation.data.formKind,
    });
    if (!otpVerification.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: otpVerification.error,
          errors: { otpCode: otpVerification.error },
        },
        { status: 400 }
      );
    }
    verificationStatus = "verified";
    verifiedAt = new Date().toISOString();
  }

  const token = process.env.STRAPI_API_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Lead storage credentials are not configured on the server. Please email hello@navosys.in directly.",
      },
      { status: 503 }
    );
  }

  const existingLeadDocId = sanitizeLeadText(body.unverifiedLeadDocumentId, 64);
  const existingLeadCode = sanitizeLeadText(body.unverifiedLeadCode, 40);
  const leadCode = existingLeadCode || buildLeadCode();
  const submittedAt = new Date().toISOString();
  const attribution = resolveServerLeadAttribution({
    request,
    rawAttribution: body.attribution,
    directUtms: {
      utmSource: validation.data.utmSource,
      utmMedium: validation.data.utmMedium,
      utmCampaign: validation.data.utmCampaign,
      utmTerm: validation.data.utmTerm,
      utmContent: validation.data.utmContent,
    },
    sourcePath: validation.data.sourcePath,
    referrer: validation.data.referrer,
  });

  const leadWithAttribution = {
    ...validation.data,
    utmSource: attribution.utmSource || "",
    utmMedium: attribution.utmMedium || "",
    utmCampaign: attribution.utmCampaign || "",
    utmTerm: attribution.utmTerm || "",
    utmContent: attribution.utmContent || "",
  };

  const notificationStatus = await sendLeadNotification({
    leadCode,
    lead: leadWithAttribution,
    verificationStatus,
  });

  const strapiBase = getStrapiBaseUrl();
  const leadPayload = {
    leadCode,
    formKind: validation.data.formKind,
    status: "new",
    verificationStatus,
    ...(verifiedAt ? { verifiedAt } : {}),
    fullName: validation.data.fullName,
    workEmail: validation.data.workEmail,
    company: validation.data.company || null,
    countryCode: validation.data.countryCode || null,
    phone: validation.data.phone || null,
    roleTitle: validation.data.roleTitle || null,
    serviceInterest: validation.data.serviceInterest || null,
    industryInterest: validation.data.industryInterest || null,
    assessmentFocus: validation.data.assessmentFocus || null,
    budgetRange: validation.data.budgetRange || null,
    timeline: validation.data.timeline || null,
    preferredDate: validation.data.preferredDate || null,
    message: validation.data.message,
    consentAccepted: validation.data.consentAccepted,
    consentTextSnapshot:
      validation.data.consentTextSnapshot || formDef.privacyConsentText,
    sourcePath: validation.data.sourcePath,
    referrer: validation.data.referrer || null,
    utmSource: attribution.utmSource,
    utmMedium: attribution.utmMedium,
    utmCampaign: attribution.utmCampaign,
    utmTerm: attribution.utmTerm,
    utmContent: attribution.utmContent,
    landingPage: attribution.landingPage,
    initialReferrer: attribution.initialReferrer,
    attributionSchemaVersion: attribution.schemaVersion,
    firstTouchAttribution: attribution.firstTouchAttribution,
    latestTouchAttribution: attribution.latestTouchAttribution,
    crmSyncStatus: "pending",
    notificationStatus,
    submittedAt,
  };

  try {
    let strapiResponse: Response;
    if (existingLeadDocId && /^[a-z0-9-]+$/i.test(existingLeadDocId)) {
      strapiResponse = await fetch(
        `${strapiBase}/api/leads/${encodeURIComponent(existingLeadDocId)}`,
        {
          method: "PUT",
          headers: {
            "content-type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ data: leadPayload }),
          cache: "no-store",
        }
      );
      if (strapiResponse.status === 404) {
        strapiResponse = await fetch(`${strapiBase}/api/leads`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ data: leadPayload }),
          cache: "no-store",
        });
      }
    } else {
      strapiResponse = await fetch(`${strapiBase}/api/leads`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ data: leadPayload }),
        cache: "no-store",
      });
    }

    if (!strapiResponse.ok) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Unable to save inquiry right now. Please try again shortly.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        leadCode,
        formKind: validation.data.formKind,
        verificationStatus,
        heading: formDef.successHeading,
        message: formDef.successBody,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: "Lead capture service is temporarily unreachable.",
      },
      { status: 503 }
    );
  }
}
