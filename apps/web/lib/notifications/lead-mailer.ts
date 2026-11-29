import nodemailer from "nodemailer";
import type { ValidatedLeadData } from "@/lib/validation/leads";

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

function formatFormKindLabel(formKind: ValidatedLeadData["formKind"]): string {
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

function buildLeadEmailContent(
  leadCode: string,
  lead: ValidatedLeadData,
  submittedAt: string
): { subject: string; text: string; html: string } {
  const kindLabel = formatFormKindLabel(lead.formKind);
  const subject = sanitizeHeaderValue(
    `[NAVOSYS] ${kindLabel} from ${lead.fullName} (${leadCode})`
  );

  const detailRows: Array<[string, string]> = [
    ["Lead Reference", leadCode],
    ["Form Type", kindLabel],
    ["Full Name", lead.fullName],
    ["Work Email", lead.workEmail],
    ["Company", lead.company],
    ["Phone", lead.phone],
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
    `New NAVOSYS ${kindLabel}`,
    "=".repeat(36),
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
        <div style="background:#253B53;color:#FFFFFF;padding:18px 24px;">
          <p style="margin:0;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#B8C8D6;">NAVOSYS Lead Intake</p>
          <h1 style="margin:6px 0 0;font-size:18px;font-weight:600;">${escapeHtml(kindLabel)} — ${escapeHtml(leadCode)}</h1>
        </div>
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
}): Promise<boolean> {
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
    host: params.smtpHost,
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

  const { subject, text, html } = buildLeadEmailContent(
    params.leadCode,
    params.lead,
    params.submittedAt
  );

  try {
    await transporter.sendMail({
      from,
      to: sanitizeHeaderValue(params.recipient),
      replyTo: sanitizeHeaderValue(params.lead.workEmail),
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
}): Promise<boolean> {
  try {
    const response = await fetch(params.webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "navosys.lead.created",
        leadCode: params.leadCode,
        to: params.recipient || null,
        formKind: params.lead.formKind,
        fullName: params.lead.fullName,
        workEmail: params.lead.workEmail,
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
 * Dispatches server-side lead notifications via real SMTP transport (Nodemailer)
 * and/or webhook when configured. Gracefully returns "skipped-unconfigured" if neither is set.
 */
export async function sendLeadNotification(params: {
  leadCode: string;
  lead: ValidatedLeadData;
}): Promise<NotificationStatus> {
  const recipient = process.env.LEAD_NOTIFICATION_TO?.trim();
  const webhookUrl = process.env.LEAD_NOTIFICATION_WEBHOOK?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const submittedAt = new Date().toISOString();

  const results: boolean[] = [];

  if (smtpHost && recipient) {
    results.push(
      await dispatchSmtpEmail({
        leadCode: params.leadCode,
        lead: params.lead,
        recipient,
        smtpHost,
        submittedAt,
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
      })
    );
  }

  if (results.length === 0) {
    return "skipped-unconfigured";
  }

  return results.every(Boolean) ? "sent" : "failed";
}
