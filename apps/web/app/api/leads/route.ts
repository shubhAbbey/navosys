import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { sendLeadNotification } from "@/lib/notifications/lead-mailer";
import { getStrapiBaseUrl } from "@/lib/strapi/client";
import { getFormDefinition } from "@/lib/strapi/forms";
import {
  checkLeadRateLimit,
  type RawLeadPayload,
  validateLeadSubmission,
} from "@/lib/validation/leads";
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

  let body: RawLeadPayload;
  try {
    body = (await request.json()) as RawLeadPayload;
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

  const leadCode = buildLeadCode();
  const submittedAt = new Date().toISOString();
  const notificationStatus = await sendLeadNotification({
    leadCode,
    lead: validation.data,
  });

  const strapiUrl = `${getStrapiBaseUrl()}/api/leads`;
  try {
    const strapiResponse = await fetch(strapiUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        data: {
          leadCode,
          formKind: validation.data.formKind,
          status: "new",
          fullName: validation.data.fullName,
          workEmail: validation.data.workEmail,
          company: validation.data.company || null,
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
          utmSource: validation.data.utmSource || null,
          utmMedium: validation.data.utmMedium || null,
          utmCampaign: validation.data.utmCampaign || null,
          utmTerm: validation.data.utmTerm || null,
          utmContent: validation.data.utmContent || null,
          crmSyncStatus: "pending",
          notificationStatus,
          submittedAt,
        },
      }),
      cache: "no-store",
    });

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
