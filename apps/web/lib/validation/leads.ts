import type { CmsFormFieldConfig, LeadFormKind } from "@/types/cms";
import { normalizeUtmValue } from "@/lib/analytics/utm";
import { normalizeCountryCode, normalizePhoneNumber } from "./phone";

export interface RawLeadPayload {
  formKind?: unknown;
  fullName?: unknown;
  workEmail?: unknown;
  company?: unknown;
  countryCode?: unknown;
  phone?: unknown;
  roleTitle?: unknown;
  serviceInterest?: unknown;
  industryInterest?: unknown;
  assessmentFocus?: unknown;
  budgetRange?: unknown;
  timeline?: unknown;
  preferredDate?: unknown;
  message?: unknown;
  consentAccepted?: unknown;
  consentTextSnapshot?: unknown;
  honeypot?: unknown;
  startedAt?: unknown;
  sourcePath?: unknown;
  referrer?: unknown;
  utmSource?: unknown;
  utmMedium?: unknown;
  utmCampaign?: unknown;
  utmTerm?: unknown;
  utmContent?: unknown;
}

export interface ValidatedLeadData {
  formKind: LeadFormKind;
  fullName: string;
  workEmail: string;
  company: string;
  countryCode: string;
  phone: string;
  roleTitle: string;
  serviceInterest: string;
  industryInterest: string;
  assessmentFocus: string;
  budgetRange: string;
  timeline: string;
  preferredDate: string;
  message: string;
  consentAccepted: boolean;
  consentTextSnapshot: string;
  sourcePath: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmTerm: string;
  utmContent: string;
}

export type LeadValidationResult =
  | { ok: true; data: ValidatedLeadData }
  | {
      ok: false;
      status: 400;
      message: string;
      errors: Record<string, string>;
      spamDetected?: boolean;
    };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_SLUG_REGEX = /^[a-z0-9-]+$/i;
const VALID_KINDS = new Set<LeadFormKind>([
  "contact",
  "quote",
  "consultation",
  "assessment",
]);

export function sanitizeLeadText(input: unknown, maxLen = 500): string {
  if (typeof input !== "string") {
    return "";
  }
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function normalizeSafeSlugParam(
  raw: string | string[] | undefined,
  allowedSlugs?: ReadonlySet<string>
): string {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val) {
    return "";
  }
  const clean = val.trim().toLowerCase();
  if (!SAFE_SLUG_REGEX.test(clean)) {
    return "";
  }
  if (allowedSlugs && !allowedSlugs.has(clean)) {
    return "";
  }
  return clean;
}

export function normalizeLeadPrefill(
  searchParams: Record<string, string | string[] | undefined>,
  options: {
    allowedServices: string[];
    allowedIndustries: string[];
    allowedAssessments?: string[];
  }
) {
  return {
    service: normalizeSafeSlugParam(
      searchParams.service,
      new Set(options.allowedServices)
    ),
    industry: normalizeSafeSlugParam(
      searchParams.industry,
      new Set(options.allowedIndustries)
    ),
    assessment: normalizeSafeSlugParam(
      searchParams.assessment,
      options.allowedAssessments
        ? new Set(options.allowedAssessments)
        : undefined
    ),
    caseStudy: normalizeSafeSlugParam(searchParams.caseStudy),
    utmSource: normalizeUtmValue(
      Array.isArray(searchParams.utm_source)
        ? searchParams.utm_source[0]
        : searchParams.utm_source
    ) || "",
    utmMedium: normalizeUtmValue(
      Array.isArray(searchParams.utm_medium)
        ? searchParams.utm_medium[0]
        : searchParams.utm_medium
    ) || "",
    utmCampaign: normalizeUtmValue(
      Array.isArray(searchParams.utm_campaign)
        ? searchParams.utm_campaign[0]
        : searchParams.utm_campaign,
      120
    ) || "",
    utmTerm: normalizeUtmValue(
      Array.isArray(searchParams.utm_term)
        ? searchParams.utm_term[0]
        : searchParams.utm_term,
      120
    ) || "",
    utmContent: normalizeUtmValue(
      Array.isArray(searchParams.utm_content)
        ? searchParams.utm_content[0]
        : searchParams.utm_content,
      120
    ) || "",
  };
}

export function validateLeadSubmission(
  raw: RawLeadPayload,
  fieldsConfig?: CmsFormFieldConfig[],
  options: { nowMs?: number; minDwellMs?: number } = {}
): LeadValidationResult {
  const honeypot = sanitizeLeadText(raw.honeypot, 120);
  if (honeypot.length > 0) {
    return {
      ok: false,
      status: 400,
      message: "Submission rejected.",
      errors: {},
      spamDetected: true,
    };
  }

  const nowMs = options.nowMs ?? Date.now();
  const minDwellMs = options.minDwellMs ?? 1200;
  if (typeof raw.startedAt === "number" && Number.isFinite(raw.startedAt)) {
    const elapsed = nowMs - raw.startedAt;
    if (elapsed >= 0 && elapsed < minDwellMs) {
      return {
        ok: false,
        status: 400,
        message: "Please take a moment before submitting the form.",
        errors: {},
        spamDetected: true,
      };
    }
  }

  const formKind =
    typeof raw.formKind === "string" &&
    VALID_KINDS.has(raw.formKind as LeadFormKind)
      ? (raw.formKind as LeadFormKind)
      : "contact";

  const fullName = sanitizeLeadText(raw.fullName, 120);
  const workEmail = sanitizeLeadText(raw.workEmail, 160).toLowerCase();
  const company = sanitizeLeadText(raw.company, 160);
  const countryCode = normalizeCountryCode(raw.countryCode);
  const rawPhone = sanitizeLeadText(raw.phone, 40);
  let phone = rawPhone;
  if (rawPhone) {
    const normalizedPhone = normalizePhoneNumber(countryCode, rawPhone);
    if (normalizedPhone.ok) {
      phone = normalizedPhone.e164;
    }
  }
  const roleTitle = sanitizeLeadText(raw.roleTitle, 100);
  const serviceInterest = sanitizeLeadText(raw.serviceInterest, 120);
  const industryInterest = sanitizeLeadText(raw.industryInterest, 120);
  const assessmentFocus = sanitizeLeadText(raw.assessmentFocus, 120);
  const budgetRange = sanitizeLeadText(raw.budgetRange, 100);
  const timeline = sanitizeLeadText(raw.timeline, 100);
  const preferredDate = sanitizeLeadText(raw.preferredDate, 120);
  const message = sanitizeLeadText(raw.message, 3000);
  const consentAccepted = raw.consentAccepted === true;
  const consentTextSnapshot = sanitizeLeadText(raw.consentTextSnapshot, 400);

  const rawSource = sanitizeLeadText(raw.sourcePath, 200);
  const sourcePath =
    rawSource.startsWith("/") && !rawSource.startsWith("//")
      ? rawSource
      : "/contact";

  const referrer = sanitizeLeadText(raw.referrer, 300);
  const utmSource = normalizeUtmValue(raw.utmSource) || "";
  const utmMedium = normalizeUtmValue(raw.utmMedium) || "";
  const utmCampaign = normalizeUtmValue(raw.utmCampaign, 120) || "";
  const utmTerm = normalizeUtmValue(raw.utmTerm, 120) || "";
  const utmContent = normalizeUtmValue(raw.utmContent, 120) || "";

  const errors: Record<string, string> = {};

  if (fullName.length < 2) {
    errors.fullName = "Please enter your full name.";
  }
  if (!EMAIL_REGEX.test(workEmail)) {
    errors.workEmail = "Please enter a valid work email address.";
  }
  if (rawPhone) {
    const phoneCheck = normalizePhoneNumber(countryCode, rawPhone);
    if (!phoneCheck.ok) {
      errors.phone = phoneCheck.error;
    }
  }
  if (message.length < 10) {
    errors.message = "Please enter at least 10 characters describing your inquiry.";
  }
  if (!consentAccepted) {
    errors.consentAccepted = "Please confirm consent before submitting.";
  }

  // Enforce CMS-configured required fields cleanly
  if (Array.isArray(fieldsConfig)) {
    const fieldValues: Record<string, string> = {
      fullName,
      workEmail,
      company,
      phone,
      roleTitle,
      serviceInterest,
      industryInterest,
      assessmentFocus,
      budgetRange,
      timeline,
      preferredDate,
      message,
    };
    for (const field of fieldsConfig) {
      if (field.required && !fieldValues[field.name] && !errors[field.name]) {
        errors[field.name] = `${field.label} is required.`;
      }
    }
  } else if (
    (formKind === "quote" || formKind === "assessment") &&
    company.length === 0
  ) {
    errors.company = "Organization is required.";
  }

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      status: 400,
      message: "Please review the highlighted fields and try again.",
      errors,
    };
  }

  return {
    ok: true,
    data: {
      formKind,
      fullName,
      workEmail,
      company,
      countryCode,
      phone,
      roleTitle,
      serviceInterest,
      industryInterest,
      assessmentFocus,
      budgetRange,
      timeline,
      preferredDate,
      message,
      consentAccepted,
      consentTextSnapshot,
      sourcePath,
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
      utmTerm,
      utmContent,
    },
  };
}

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

export function checkLeadRateLimit(
  clientKey: string,
  options: { maxRequests?: number; windowMs?: number; nowMs?: number } = {}
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const maxRequests = options.maxRequests ?? 5;
  const windowMs = options.windowMs ?? 10 * 60 * 1000;
  const nowMs = options.nowMs ?? Date.now();
  const cutoff = nowMs - windowMs;

  // Bounded eviction when map grows
  if (rateBuckets.size > 1000) {
    for (const [key, bucket] of rateBuckets.entries()) {
      const active = bucket.timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        rateBuckets.delete(key);
      } else {
        bucket.timestamps = active;
      }
    }
  }

  const bucket = rateBuckets.get(clientKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    rateBuckets.set(clientKey, bucket);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  bucket.timestamps.push(nowMs);
  rateBuckets.set(clientKey, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetLeadRateLimiterForTests(): void {
  rateBuckets.clear();
}
