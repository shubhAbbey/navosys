import { NextResponse } from "next/server";
import { sendLeadOtpEmail } from "@/lib/notifications/lead-mailer";
import {
  checkLeadRateLimit,
  sanitizeLeadText,
} from "@/lib/validation/leads";
import {
  createOtpChallenge,
  maskEmailAddress,
  normalizePhoneNumber,
} from "@/lib/validation/otp";
import type { LeadFormKind } from "@/types/cms";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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
  const rate = checkLeadRateLimit(`otp:${clientIp}`, {
    maxRequests: 6,
    windowMs: 10 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "Too many OTP requests. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: {
    formKind?: unknown;
    countryCode?: unknown;
    phone?: unknown;
    workEmail?: unknown;
    fullName?: unknown;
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
      : "quote";

  const phoneResult = normalizePhoneNumber(body.countryCode, body.phone);
  if (!phoneResult.ok) {
    return NextResponse.json(
      {
        ok: false,
        message: phoneResult.error,
        errors: { phone: phoneResult.error },
      },
      { status: 400 }
    );
  }

  const workEmail = sanitizeLeadText(body.workEmail, 160).toLowerCase();
  const hasSmsWebhook = Boolean(process.env.SMS_WEBHOOK_URL?.trim());
  if (!hasSmsWebhook && !EMAIL_REGEX.test(workEmail)) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Please enter your work email address so we can deliver your verification OTP.",
        errors: {
          workEmail: "Enter a valid work email to receive the OTP code.",
        },
      },
      { status: 400 }
    );
  }

  const fullName = sanitizeLeadText(body.fullName, 120);
  const channel: "email" | "sms" = hasSmsWebhook ? "sms" : "email";
  const challenge = createOtpChallenge({
    phone: phoneResult.e164,
    email: workEmail,
    formKind,
    channel,
  });

  const deliveryStatus = await sendLeadOtpEmail({
    to: workEmail,
    code: challenge.code,
    phone: phoneResult.e164,
    formKind,
    recipientName: fullName,
  });

  if (deliveryStatus === "skipped-unconfigured") {
    return NextResponse.json(
      {
        ok: false,
        message:
          "OTP delivery service is not configured yet. You may submit the form directly and our team will follow up.",
      },
      { status: 503 }
    );
  }

  if (deliveryStatus === "failed") {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Unable to send OTP right now. Please check your email address or submit without OTP.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      otpToken: challenge.otpToken,
      normalizedPhone: phoneResult.e164,
      countryCode: phoneResult.countryCode,
      expiresInSeconds: 600,
      deliveryChannel: channel,
      maskedTarget:
        channel === "sms" ? phoneResult.e164 : maskEmailAddress(workEmail),
    },
    { status: 200 }
  );
}
