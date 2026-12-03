import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { resolveServerLeadAttribution } from "@/lib/analytics/server-attribution";
import { sendLeadNotification } from "@/lib/notifications/lead-mailer";
import { getStrapiBaseUrl } from "@/lib/strapi/client";
import {
  checkLeadRateLimit,
  sanitizeLeadText,
} from "@/lib/validation/leads";
import {
  normalizePhoneNumber,
  verifyIssuedOtpToken,
} from "@/lib/validation/otp";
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
  const rate = checkLeadRateLimit(`unverified:${clientIp}`, {
    maxRequests: 6,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, message: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const rawText = await request.text();
    body = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid payload." },
      { status: 400 }
    );
  }

  const formKind: LeadFormKind =
    typeof body.formKind === "string" &&
    ["contact", "quote", "consultation", "assessment"].includes(body.formKind)
      ? (body.formKind as LeadFormKind)
      : "quote";

  const phoneResult = normalizePhoneNumber(body.countryCode, body.phone);
  if (!phoneResult.ok) {
    return NextResponse.json(
      { ok: false, message: phoneResult.error },
      { status: 400 }
    );
  }

  const workEmail = sanitizeLeadText(body.workEmail, 160).toLowerCase();
  const tokenCheck = verifyIssuedOtpToken({
    otpToken: body.otpToken,
    phone: phoneResult.e164,
    email: workEmail,
    formKind,
  });

  if (!tokenCheck.ok) {
    return NextResponse.json(
      { ok: false, message: tokenCheck.error },
      { status: 400 }
    );
  }

  const token = process.env.STRAPI_API_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      { ok: false, message: "Lead storage credentials are not configured." },
      { status: 503 }
    );
  }

  const fullName = sanitizeLeadText(body.fullName, 120) || "Prospective Inquiry";
  const company = sanitizeLeadText(body.company, 160);
  const rawMessage = sanitizeLeadText(body.message, 3000);
  const message =
    rawMessage.length >= 10
      ? rawMessage
      : "Unverified lead captured automatically after OTP request timeout (OTP was not completed).";
  const rawSource = sanitizeLeadText(body.sourcePath, 200);
  const sourcePath =
    rawSource.startsWith("/") && !rawSource.startsWith("//")
      ? rawSource
      : "/contact";

  const leadCode = buildLeadCode();
  const submittedAt = new Date().toISOString();
  const rawReferrer = sanitizeLeadText(body.referrer, 300);
  const attribution = resolveServerLeadAttribution({
    request,
    rawAttribution: body.attribution,
    directUtms: {
      utmSource: sanitizeLeadText(body.utmSource, 80),
      utmMedium: sanitizeLeadText(body.utmMedium, 80),
      utmCampaign: sanitizeLeadText(body.utmCampaign, 120),
      utmTerm: sanitizeLeadText(body.utmTerm, 120),
      utmContent: sanitizeLeadText(body.utmContent, 120),
    },
    sourcePath,
    referrer: rawReferrer,
  });

  const notificationStatus = await sendLeadNotification({
    leadCode,
    verificationStatus: "unverified",
    lead: {
      formKind,
      fullName,
      workEmail,
      company,
      countryCode: phoneResult.countryCode,
      phone: phoneResult.e164,
      roleTitle: sanitizeLeadText(body.roleTitle, 100),
      serviceInterest: sanitizeLeadText(body.serviceInterest, 120),
      industryInterest: sanitizeLeadText(body.industryInterest, 120),
      assessmentFocus: sanitizeLeadText(body.assessmentFocus, 120),
      budgetRange: sanitizeLeadText(body.budgetRange, 100),
      timeline: sanitizeLeadText(body.timeline, 100),
      preferredDate: sanitizeLeadText(body.preferredDate, 120),
      message,
      consentAccepted: body.consentAccepted === true,
      consentTextSnapshot: sanitizeLeadText(body.consentTextSnapshot, 400),
      sourcePath,
      referrer: rawReferrer,
      utmSource: attribution.utmSource || "",
      utmMedium: attribution.utmMedium || "",
      utmCampaign: attribution.utmCampaign || "",
      utmTerm: attribution.utmTerm || "",
      utmContent: attribution.utmContent || "",
    },
  });

  try {
    const strapiResponse = await fetch(`${getStrapiBaseUrl()}/api/leads`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        data: {
          leadCode,
          formKind,
          status: "new",
          verificationStatus: "unverified",
          fullName,
          workEmail: workEmail || null,
          company: company || null,
          countryCode: phoneResult.countryCode,
          phone: phoneResult.e164,
          roleTitle: sanitizeLeadText(body.roleTitle, 100) || null,
          serviceInterest: sanitizeLeadText(body.serviceInterest, 120) || null,
          industryInterest: sanitizeLeadText(body.industryInterest, 120) || null,
          assessmentFocus: sanitizeLeadText(body.assessmentFocus, 120) || null,
          budgetRange: sanitizeLeadText(body.budgetRange, 100) || null,
          timeline: sanitizeLeadText(body.timeline, 100) || null,
          preferredDate: sanitizeLeadText(body.preferredDate, 120) || null,
          message,
          consentAccepted: body.consentAccepted === true,
          consentTextSnapshot:
            sanitizeLeadText(body.consentTextSnapshot, 400) || null,
          sourcePath,
          referrer: rawReferrer || null,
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
          metadata: {
            captureType: "otp_timeout_unverified",
            otpChallengeId: tokenCheck.challengeId,
          },
        },
      }),
      cache: "no-store",
    });

    if (!strapiResponse.ok) {
      return NextResponse.json(
        { ok: false, message: "Unable to record unverified lead." },
        { status: 502 }
      );
    }

    const strapiJson = (await strapiResponse.json()) as {
      data?: { documentId?: string };
    };

    return NextResponse.json(
      {
        ok: true,
        leadCode,
        documentId: strapiJson.data?.documentId ?? null,
        verificationStatus: "unverified",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Lead service unavailable." },
      { status: 502 }
    );
  }
}
