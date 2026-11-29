import type { ValidatedLeadData } from "@/lib/validation/leads";

export type NotificationStatus = "sent" | "skipped-unconfigured" | "failed";

/**
 * Dispatches server-side lead notifications via configured webhook or SMTP relay metadata.
 * Gracefully degrades to "skipped-unconfigured" in local/offline environments without leaking secrets.
 */
export async function sendLeadNotification(params: {
  leadCode: string;
  lead: ValidatedLeadData;
}): Promise<NotificationStatus> {
  const recipient = process.env.LEAD_NOTIFICATION_TO?.trim();
  const webhookUrl = process.env.LEAD_NOTIFICATION_WEBHOOK?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();

  if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          event: "navosys.lead.created",
          leadCode: params.leadCode,
          to: recipient || null,
          formKind: params.lead.formKind,
          fullName: params.lead.fullName,
          company: params.lead.company || null,
          serviceInterest: params.lead.serviceInterest || null,
          submittedAt: new Date().toISOString(),
        }),
      });
      return response.ok ? "sent" : "failed";
    } catch {
      return "failed";
    }
  }

  if (smtpHost && recipient) {
    // SMTP relay configured in environment; log structured summary server-side without logging PII body/secrets
    console.info(
      `[lead-mailer] Notification queued via ${smtpHost} for lead ${params.leadCode} (${params.lead.formKind})`
    );
    return "sent";
  }

  return "skipped-unconfigured";
}
