import nodemailer from "nodemailer";
import type { ValidatedLeadData } from "@/lib/validation/leads";
import type { LeadFormKind } from "@/types/cms";

export type NotificationStatus = "sent" | "skipped-unconfigured" | "failed";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function parseSmtpPort(raw: string | undefined): number {
  const parsed = Number.parseInt((raw ?? "").trim(), 10);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 65535) {
    return parsed;
  }
  return 587;
}

function formatFormKindLabel(formKind: LeadFormKind): string {
  switch (formKind) {
    case "quote":
      return "Quote Request";
    case "consultation":
      return "Consultation Booking";
    case "assessment":
      return "Technical Assessment";
    default:
      return "Contact Inquiry";
  }
}

function buildSmtpTransporter(smtpHost: string) {
  const port = parseSmtpPort(process.env.SMTP_PORT);
  const smtpUser = process.env.SMTP_USER?.trim() || "";
  const smtpPass = process.env.SMTP_PASS?.trim() || "";
  const explicitSecure = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure =
    explicitSecure === "true"
      ? true
      : explicitSecure === "false"
        ? false
        : port === 465;

  const configuredFrom = process.env.SMTP_FROM?.trim();
  const defaultFrom = smtpUser.includes("@")
    ? `NAVOSYS Website <${smtpUser}>`
    : "NAVOSYS Website <no-reply@navosys.in>";
  const from = sanitizeHeaderValue(configuredFrom || defaultFrom);

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port,
    secure,
    ...(smtpUser && smtpPass
      ? {
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        }
      : {}),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  return { transporter, from };
}

function buildEmailBrandHeader(params: {
  eyebrow: string;
  heading: string;
}): string {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://navosys.in"
  ).replace(/\/+$/, "");

  return `
        <div style="background:#253B53;color:#FFFFFF;padding:18px 24px;">
          <table role="presentation" style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="vertical-align:middle;">
                <p style="margin:0;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#B8C8D6;">${escapeHtml(params.eyebrow)}</p>
                <h1 style="margin:6px 0 0;font-size:18px;font-weight:600;color:#FFFFFF;">${escapeHtml(params.heading)}</h1>
              </td>
              <td style="vertical-align:middle;text-align:right;width:56px;">
                <img src="${escapeHtml(siteUrl)}/brand/navosys-mark-dark.svg" alt="NAVOSYS" width="44" height="20" style="display:inline-block;height:20px;width:auto;border:0;" />
              </td>
            </tr>
          </table>
        </div>`.trim();
}

function buildLeadEmailContent(params: {
  leadCode: string;
  lead: ValidatedLeadData;
  submittedAt: string;
  verificationStatus: "verified" | "unverified";
}): { subject: string; text: string; html: string } {
  const { leadCode, lead, submittedAt, verificationStatus } = params;
  const kindLabel = formatFormKindLabel(lead.formKind);
  const verificationBadge =
    verificationStatus === "verified" ? "Verified Lead" : "Unverified Lead";

  const subject = sanitizeHeaderValue(
    `[NAVOSYS] [${verificationBadge}] ${kindLabel} from ${lead.fullName} (${leadCode})`
  );

  const detailRows: Array<[string, string]> = [
    ["Lead Reference", leadCode],
    ["Verification Status", verificationBadge],
    ["Form Type", kindLabel],
    ["Full Name", lead.fullName],
    ["Work Email", lead.workEmail],
    ["Country Code", lead.countryCode],
    ["Mobile / Phone", lead.phone],
    ["Company", lead.company],
    ["Role / Title", lead.roleTitle],
    ["Service Interest", lead.serviceInterest],
    ["Industry", lead.industryInterest],
    ["Assessment Focus", lead.assessmentFocus],
    ["Budget Range", lead.budgetRange],
    ["Timeline", lead.timeline],
    ["Preferred Date", lead.preferredDate],
    ["Source Page", lead.sourcePath],
    ["Referrer", lead.referrer],
    [
      "UTM Attribution",
      [
        lead.utmSource && `source=${lead.utmSource}`,
        lead.utmMedium && `medium=${lead.utmMedium}`,
        lead.utmCampaign && `campaign=${lead.utmCampaign}`,
        lead.utmTerm && `term=${lead.utmTerm}`,
        lead.utmContent && `content=${lead.utmContent}`,
      ]
        .filter(Boolean)
        .join(", "),
    ],
    ["Submitted At", submittedAt],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]?.trim()));

  const text = [
    `New NAVOSYS ${kindLabel} (${verificationBadge})`,
    "=".repeat(42),
    ...detailRows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Message:",
    lead.message,
  ].join("\n");

  const htmlRows = detailRows
    .map(
      ([label, value]) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #DFE7EE;color:#657483;font-weight:600;vertical-align:top;width:160px;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #DFE7EE;color:#263444;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F5F8FB;padding:24px;color:#263444;">
      <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #DFE7EE;border-radius:12px;overflow:hidden;">
        ${buildEmailBrandHeader({
          eyebrow: `NAVOSYS Lead Intake · ${verificationBadge}`,
          heading: `${kindLabel} — ${leadCode}`,
        })}
        <div style="padding:20px 24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            ${htmlRows}
          </table>
          <div style="margin-top:20px;padding:16px;background:#F5F8FB;border:1px solid #DFE7EE;border-radius:8px;">
            <p style="margin:0 0 8px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#657483;">Project Scope / Message</p>
            <p style="margin:0;white-space:pre-wrap;font-size:14px;line-height:1.6;color:#263444;">${escapeHtml(lead.message)}</p>
          </div>
        </div>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

async function dispatchSmtpEmail(params: {
  leadCode: string;
  lead: ValidatedLeadData;
  recipient: string;
  smtpHost: string;
  submittedAt: string;
  verificationStatus: "verified" | "unverified";
}): Promise<boolean> {
  const { transporter, from } = buildSmtpTransporter(params.smtpHost);
  const { subject, text, html } = buildLeadEmailContent({
    leadCode: params.leadCode,
    lead: params.lead,
    submittedAt: params.submittedAt,
    verificationStatus: params.verificationStatus,
  });

  try {
    await transporter.sendMail({
      from,
      to: sanitizeHeaderValue(params.recipient),
      ...(params.lead.workEmail
        ? { replyTo: sanitizeHeaderValue(params.lead.workEmail) }
        : {}),
      subject,
      text,
      html,
    });
    return true;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown SMTP error";
    console.error(
      `[lead-mailer] Failed to send SMTP notification for lead ${params.leadCode}: ${errorMessage}`
    );
    return false;
  }
}

async function dispatchWebhookNotification(params: {
  webhookUrl: string;
  leadCode: string;
  lead: ValidatedLeadData;
  recipient: string | undefined;
  submittedAt: string;
  verificationStatus: "verified" | "unverified";
}): Promise<boolean> {
  try {
    const response = await fetch(params.webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "navosys.lead.created",
        leadCode: params.leadCode,
        verificationStatus: params.verificationStatus,
        to: params.recipient || null,
        formKind: params.lead.formKind,
        fullName: params.lead.fullName,
        workEmail: params.lead.workEmail || null,
        phone: params.lead.phone || null,
        company: params.lead.company || null,
        serviceInterest: params.lead.serviceInterest || null,
        submittedAt: params.submittedAt,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Dispatches a 6-digit verification OTP email via configured SMTP (and optional SMS webhook).
 */
export async function sendLeadOtpEmail(params: {
  to: string;
  code: string;
  phone: string;
  formKind: LeadFormKind;
  recipientName?: string;
}): Promise<NotificationStatus> {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smsWebhookUrl = process.env.SMS_WEBHOOK_URL?.trim();
  const kindLabel = formatFormKindLabel(params.formKind);

  if (smsWebhookUrl && /^https?:\/\//i.test(smsWebhookUrl)) {
    try {
      const smsRes = await fetch(smsWebhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          to: params.phone,
          code: params.code,
          message: `Your NAVOSYS verification OTP for ${kindLabel} is ${params.code}. Valid for 10 minutes.`,
        }),
      });
      if (smsRes.ok) {
        return "sent";
      }
    } catch {
      // Fall through to SMTP fallback when available
    }
  }

  if (!smtpHost || !params.to) {
    return "skipped-unconfigured";
  }

  const { transporter, from } = buildSmtpTransporter(smtpHost);
  const greetingName = params.recipientName?.trim() || "there";
  const subject = sanitizeHeaderValue(
    `[NAVOSYS] Your verification OTP: ${params.code}`
  );

  const text = [
    `Hello ${greetingName},`,
    "",
    `Your NAVOSYS verification code for ${kindLabel} (${params.phone}) is: ${params.code}`,
    "",
    "Enter this 6-digit code in the form to verify your submission. This code expires in 10 minutes.",
    "If you did not request this verification, you can safely ignore this message.",
  ].join("\n");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#F5F8FB;padding:24px;color:#263444;">
      <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #DFE7EE;border-radius:12px;overflow:hidden;">
        ${buildEmailBrandHeader({
          eyebrow: "NAVOSYS Verification",
          heading: `${kindLabel} OTP`,
        })}
        <div style="padding:24px;">
          <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">Hello ${escapeHtml(greetingName)},</p>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
            Use the code below to verify your mobile number (<strong>${escapeHtml(params.phone)}</strong>) on the NAVOSYS inquiry form:
          </p>
          <div style="margin:18px 0;padding:16px;background:#F5F8FB;border:1px solid #DFE7EE;border-radius:8px;text-align:center;">
            <span style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:0.24em;color:#253B53;">${escapeHtml(params.code)}</span>
          </div>
          <p style="margin:0;font-size:12px;color:#657483;">This code expires in 10 minutes. If you did not request this verification, please ignore this email.</p>
        </div>
      </div>
    </div>
  `.trim();

  try {
    await transporter.sendMail({
      from,
      to: sanitizeHeaderValue(params.to),
      subject,
      text,
      html,
    });
    return "sent";
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown SMTP error";
    console.error(`[lead-mailer] Failed to send OTP email: ${errorMessage}`);
    return "failed";
  }
}

/**
 * Dispatches server-side lead notifications via real SMTP transport (Nodemailer)
 * and/or webhook when configured. Gracefully returns "skipped-unconfigured" if neither is set.
 */
export async function sendLeadNotification(params: {
  leadCode: string;
  lead: ValidatedLeadData;
  verificationStatus?: "verified" | "unverified";
}): Promise<NotificationStatus> {
  const recipient = process.env.LEAD_NOTIFICATION_TO?.trim();
  const webhookUrl = process.env.LEAD_NOTIFICATION_WEBHOOK?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const submittedAt = new Date().toISOString();
  const verificationStatus = params.verificationStatus ?? "unverified";

  const results: boolean[] = [];

  if (smtpHost && recipient) {
    results.push(
      await dispatchSmtpEmail({
        leadCode: params.leadCode,
        lead: params.lead,
        recipient,
        smtpHost,
        submittedAt,
        verificationStatus,
      })
    );
  }

  if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
    results.push(
      await dispatchWebhookNotification({
        webhookUrl,
        leadCode: params.leadCode,
        lead: params.lead,
        recipient,
        submittedAt,
        verificationStatus,
      })
    );
  }

  if (results.length === 0) {
    return "skipped-unconfigured";
  }

  return results.every(Boolean) ? "sent" : "failed";
}
