import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { LeadFormKind } from "@/types/cms";

export {
  COUNTRY_CODE_OPTIONS,
  maskEmailAddress,
  normalizeCountryCode,
  normalizePhoneNumber,
  type CountryCodeOption,
  type PhoneNormalizationResult,
} from "./phone";

const OTP_CODE_REGEX = /^\d{6}$/;

function getOtpSigningSecret(): string {
  return (
    process.env.OTP_SIGNING_SECRET?.trim() ||
    process.env.STRAPI_PREVIEW_SECRET?.trim() ||
    process.env.STRAPI_API_TOKEN?.trim() ||
    "navosys-local-dev-otp-secret"
  );
}

function signPayload(input: string): string {
  return createHmac("sha256", getOtpSigningSecret())
    .update(input)
    .digest("hex");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

interface SignedOtpEnvelope {
  v: 1;
  id: string;
  exp: number;
  ch: "email" | "sms";
  isig: string;
  vsig: string;
}

/**
 * Generates a stateless 6-digit OTP and signed HMAC token usable across serverless instances.
 * Server-only (uses node:crypto).
 */
export function createOtpChallenge(params: {
  phone: string;
  email: string;
  formKind: LeadFormKind;
  channel: "email" | "sms";
  nowMs?: number;
  ttlMs?: number;
}): { code: string; otpToken: string; expiresAt: number } {
  const nowMs = params.nowMs ?? Date.now();
  const expiresAt = nowMs + (params.ttlMs ?? 10 * 60 * 1000);
  const challengeId = randomBytes(8).toString("hex");
  const code = String(randomInt(100000, 1000000));
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanPhone = params.phone.trim();

  const isig = signPayload(
    `issued:${challengeId}:${cleanPhone}:${cleanEmail}:${params.formKind}:${expiresAt}`
  );
  const vsig = signPayload(
    `verify:${challengeId}:${code}:${cleanPhone}:${cleanEmail}:${params.formKind}:${expiresAt}`
  );

  const envelope: SignedOtpEnvelope = {
    v: 1,
    id: challengeId,
    exp: expiresAt,
    ch: params.channel,
    isig,
    vsig,
  };

  const otpToken = Buffer.from(JSON.stringify(envelope), "utf8").toString(
    "base64url"
  );

  return { code, otpToken, expiresAt };
}

function parseOtpToken(otpToken: unknown): SignedOtpEnvelope | null {
  if (typeof otpToken !== "string" || !otpToken.trim()) {
    return null;
  }
  try {
    const decoded = Buffer.from(otpToken.trim(), "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<SignedOtpEnvelope>;
    if (
      parsed.v !== 1 ||
      typeof parsed.id !== "string" ||
      typeof parsed.exp !== "number" ||
      typeof parsed.isig !== "string" ||
      typeof parsed.vsig !== "string"
    ) {
      return null;
    }
    return parsed as SignedOtpEnvelope;
  } catch {
    return null;
  }
}

export function verifyIssuedOtpToken(params: {
  otpToken: unknown;
  phone: string;
  email: string;
  formKind: LeadFormKind;
  nowMs?: number;
}): { ok: true; challengeId: string } | { ok: false; error: string } {
  const envelope = parseOtpToken(params.otpToken);
  if (!envelope) {
    return { ok: false, error: "OTP session is invalid. Please request a new OTP." };
  }

  const nowMs = params.nowMs ?? Date.now();
  if (nowMs > envelope.exp) {
    return { ok: false, error: "OTP has expired. Please request a new OTP." };
  }

  const expectedIssued = signPayload(
    `issued:${envelope.id}:${params.phone.trim()}:${params.email.trim().toLowerCase()}:${params.formKind}:${envelope.exp}`
  );

  if (!timingSafeHexEqual(expectedIssued, envelope.isig)) {
    return {
      ok: false,
      error: "Mobile number or email changed after OTP request. Please request a new OTP.",
    };
  }

  return { ok: true, challengeId: envelope.id };
}

export function verifyOtpChallenge(params: {
  otpToken: unknown;
  otpCode: unknown;
  phone: string;
  email: string;
  formKind: LeadFormKind;
  nowMs?: number;
}): { ok: true } | { ok: false; error: string } {
  const issuedCheck = verifyIssuedOtpToken(params);
  if (!issuedCheck.ok) {
    return issuedCheck;
  }

  const code = typeof params.otpCode === "string" ? params.otpCode.trim() : "";
  if (!OTP_CODE_REGEX.test(code)) {
    return { ok: false, error: "Please enter the 6-digit numeric OTP code." };
  }

  const envelope = parseOtpToken(params.otpToken);
  if (!envelope) {
    return { ok: false, error: "Invalid OTP challenge." };
  }

  const expectedVerify = signPayload(
    `verify:${envelope.id}:${code}:${params.phone.trim()}:${params.email.trim().toLowerCase()}:${params.formKind}:${envelope.exp}`
  );

  if (!timingSafeHexEqual(expectedVerify, envelope.vsig)) {
    return { ok: false, error: "Invalid OTP code. Please verify and try again." };
  }

  return { ok: true };
}
